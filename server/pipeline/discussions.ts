import type { EvidenceRole } from '#shared/enums.ts';
import { label } from '#shared/vocabulary.ts';
import type { DecisionReading, LinkJudgment } from '../commands/pipeline-api.ts';
import { buildExtractDecisionsInput } from '../llm/inputs/extractDecisions.ts';
import { buildJudgeLinkInput } from '../llm/inputs/judgeLink.ts';
import { changedIdentifiers, changedOperations, diffOperation } from '../rules/contractDiff.ts';
import { endpointOverlapSignal, explicitReferenceSignal, linkConfidence, timingSignal } from '../rules/confidence.ts';
import { prefilterThread } from '../rules/prefilter.ts';
import { threadSubject } from '../rules/subjects.ts';
import { containsIdentifier, pathMentions } from '../rules/text.ts';
import { threadKey } from '../sources/cache.ts';
import { isoToSlackTs, slackTsToIso } from '../sources/slackTime.ts';
import { observeThread, type ThreadObservation } from '../sources/subjects.ts';
import { observe, publish, type PipelineDeps } from './context.ts';
import { hasRepliesAfterWindow, repliesInWindow, type Discovery } from './discovery.ts';
import type { AnalyzedPull } from './impact.ts';
import type { ActiveRun } from './runs.ts';

async function loadThread(
  deps: PipelineDeps, run: ActiveRun, channelId: string, rootTs: string,
  options: { affectsWindow: boolean; onDeleted: () => void; slackBefore?: string; include: (value: ThreadObservation) => boolean },
) {
  const result = await observe(deps, run, threadSubject(channelId, rootTs), () =>
    observeThread(deps.slack, channelId, rootTs, { maxPages: deps.limits.slack.pageCapPerRun, ...(options.slackBefore ? { before: options.slackBefore } : {}) }), options);
  if (!result) return null;
  deps.cache.threads.set(threadKey(channelId, rootTs), result.value.messages);
  return { channelId, rootTs, ...result.value, observationNo: result.observationNo };
}
type ReadThread = NonNullable<Awaited<ReturnType<typeof loadThread>>>;

export async function readDiscussions(
  deps: PipelineDeps,
  run: ActiveRun,
  discovery: Discovery,
  refs: readonly { channelId: string; rootTs: string }[] = [],
) {
  run.check();
  if (discovery.capped) run.reasons.add('slack_history_too_long');
  if (discovery.unreadable.length > 0) {
    run.reasons.add('slack_unreachable');
    if (run.snapshot.kind === 'scan') {
      const channels = [...discovery.unreadable];
      run.snapshot.notices.push({ kind: 'channels_unreadable', channels, label: label('decisions.channels_unreadable', { channels: channels.join(', ') }) });
    }
  }
  const allowed = new Set(deps.sources.slack.channels.filter((ch) => ch.whitelisted).map((ch) => ch.id));
  const window = new Map<string, { channelId: string; rootTs: string }>();
  for (const item of [...discovery.threads, ...refs]) {
    if (allowed.has(item.channelId)) window.set(threadKey(item.channelId, item.rootTs), item);
  }
  const known = deps.queries.getKnownDecisionThreads().filter((thread) => allowed.has(thread.channelId));
  const exceptions = new Set([...known, ...refs].map(({ channelId, rootTs }) => threadKey(channelId, rootTs)));
  const { since, until } = run.snapshot.window;
  const upper = isoToSlackTs(until);
  const ambiguous = new Set(discovery.threads.filter((thread) => !thread.createdInWindow && hasRepliesAfterWindow(thread, until)).map(({ channelId, rootTs }) => threadKey(channelId, rootTs)));
  const ordered = [...window.values()].sort((a, b) => a.rootTs.localeCompare(b.rootTs) || a.channelId.localeCompare(b.channelId));
  ordered.push(...known.filter((thread) => !window.has(threadKey(thread.channelId, thread.rootTs))).slice(0, deps.limits.slack.knownThreadBudget));

  const threads: ReadThread[] = [];
  const refreshed = new Set<string>();
  for (const { channelId, rootTs } of ordered) {
    const key = threadKey(channelId, rootTs);
    const thread = await loadThread(deps, run, channelId, rootTs, {
      affectsWindow: window.has(key),
      ...(exceptions.has(key) ? {} : { slackBefore: upper }),
      onDeleted: () => refreshed.add(key),
      include: (read) => read.kind !== 'observed' || exceptions.has(key) || !ambiguous.has(key) || repliesInWindow(read.messages, since, until).length > 0,
    });
    if (thread?.messages.length) threads.push(thread);
    if (thread) refreshed.add(key);
  }
  const count = known.filter((thread) => refreshed.has(threadKey(thread.channelId, thread.rootTs))).length;
  const { coverage } = run.snapshot;
  if (discovery.coverageSince && !run.reasons.has('slack_unreachable')) {
    coverage.slackThreadsSince = discovery.coverageSince;
    coverage.labels.push(label('catchup.slack_coverage', { date: discovery.coverageSince.slice(0, 10) }));
  }
  if (known.length > 0) coverage.knownThreads = { refreshed: count, total: known.length };
  if (count < known.length) coverage.labels.push(label('catchup.known_threads', { refreshed: count, total: known.length }));
  return threads;
}

export async function extractDiscussions(
  deps: PipelineDeps, run: ActiveRun, threads: readonly ReadThread[],
  filter?: Parameters<typeof prefilterThread>[1],
) {
  const observed = new Map(threads.map((thread) => [threadKey(thread.channelId, thread.rootTs), thread]));
  const identifiers = new Map<string, readonly string[]>();
  const previous = new Map(deps.queries.getCurrentDecisionVersions().map((version) => [threadKey(version.channelId, version.rootTs), version]));
  let found = 0;
  for (const thread of threads) {
    run.check();
    const key = threadKey(thread.channelId, thread.rootTs);
    if (filter && !prefilterThread({ ...thread, decisionId: previous.get(key)?.decisionId ?? null }, filter).passes) continue;
    const built = buildExtractDecisionsInput(thread);
    const result = await deps.llm.call(built, { runId: run.snapshot.runId, signal: run.controller.signal });
    run.check();
    if (result.status === 'budget_paused') run.budgetPaused();
    if (result.status !== 'ok') continue;
    for (const candidate of result.output.candidates) {
      const evidence = new Map<string, DecisionReading['evidence'][number]>();
      const cite = (id: string, role: EvidenceRole) => {
        const target = built.aliases.get(id);
        if (target?.kind !== 'message') return;
        const digest = thread.messageDigests[target.ts];
        if (digest !== undefined) evidence.set(`${target.ts}:${role}`, { ts: target.ts, role, digest });
      };
      cite(candidate.proposal_msg_id, 'proposal');
      for (const id of candidate.agreement_msg_ids) cite(id, id === candidate.proposal_msg_id ? 'reaction' : 'agreement');
      for (const id of candidate.change_msg_ids) cite(id, 'change');
      const applied = publish(deps, run, { decisionReadings: [{
        channelId: thread.channelId, rootTs: thread.rootTs, summary: candidate.summary, aiStatus: candidate.status,
        evidence: [...evidence.values()], promptVersion: result.promptVersion, threadObservationNo: thread.observationNo,
      }] });
      if (applied) {
        identifiers.set(key, candidate.mentioned_identifiers);
        found++;
      }
    }
  }
  return { observed, identifiers, found };
}

export async function judgeDiscussions(
  deps: PipelineDeps, run: ActiveRun, pulls: readonly AnalyzedPull[], extraction: Awaited<ReturnType<typeof extractDiscussions>>,
) {
  const versions = deps.queries.getCurrentDecisionVersions();
  for (const candidate of pulls) {
    const pr = candidate.pull;
    const operations = changedOperations(candidate.diff);
    const changed = changedIdentifiers(candidate.diff);
    const elements = operations.flatMap((op) => {
      const diff = diffOperation(candidate.diff, op);
      return diff.status === 'diffed' ? diff.changes : [];
    });
    const pairs = versions.flatMap((decision) => {
      const key = threadKey(decision.channelId, decision.rootTs);
      const thread = extraction.observed.get(key);
      if (!thread) return [];
      const messages = thread.messages.filter((message) => decision.evidenceTs.includes(message.ts));
      if (messages.length !== new Set(decision.evidenceTs).size) return [];
      return [{ decision, key, thread, messages }];
    });
    // One pair per invocation keeps fixture keys and aliases stable across decision creation order.
    for (const { decision, key, thread, messages } of pairs) {
      run.check();
      const built = buildJudgeLinkInput({
        pr: { ...pr, changedElements: elements.map((element, i) => ({ ...element, ref: String(i) })) },
        decisions: [{ decisionId: decision.decisionId, summary: decision.summary, messages }],
      }, { maxDecisions: deps.rules.llmOutput.judgeLinkMaxDecisions });
      const result = await deps.llm.call(built, { runId: run.snapshot.runId, signal: run.controller.signal });
      run.check();
      if (result.status === 'budget_paused') run.budgetPaused();
      if (result.status !== 'ok') continue;
      const judged = result.output.judgments[0];
      if (!judged) continue;
      const mentioned = extraction.identifiers.get(key) ?? [
        ...pathMentions(decision.summary), ...changed.filter((id) => containsIdentifier(decision.summary, id)),
      ];
      const score = linkConfidence({
        explicitReference: explicitReferenceSignal({ ...thread, decisionId: decision.decisionId, messageTs: thread.messages.map((m) => m.ts), pr: { ...pr, referencedThreads: candidate.referencedThreads } }),
        endpointOverlap: endpointOverlapSignal({ mentionedIdentifiers: mentioned, changedOperations: operations, changedIdentifiers: changed }),
        timing: timingSignal({ pr: { createdAt: pr.createdAt ?? pr.updatedAt, updatedAt: pr.updatedAt }, thread: { firstAt: slackTsToIso(thread.rootTs), lastAt: slackTsToIso(thread.messages.at(-1)!.ts) }, windowDays: deps.rules.link.timingWindowDays }),
        agreement: judged.agreement,
      });
      const outcome: LinkJudgment['outcome'] = score.confidence === null
        ? { kind: 'no_suggestion', agreement: judged.agreement }
        : { kind: 'scored', confidence: score.confidence, signals: score.signals, rationale: judged.rationale, agreement: judged.agreement, signalsDisagree: score.signalsDisagree };
      publish(deps, run, { linkJudgments: [{
        channelId: thread.channelId, rootTs: thread.rootTs, prNumber: pr.number, prHeadSha: pr.headSha,
        decisionVersionId: decision.id, threadObservationNo: thread.observationNo, prObservationNo: candidate.observationNo, outcome,
      }] });
    }
  }
}
