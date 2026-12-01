import { limitedCardIdFor } from '../queries/cards.ts';
import { changedIdentifiers } from '../rules/contractDiff.ts';
import { prStateLabelRef } from '../rules/prLabels.ts';
import { classifySourceError } from '../sources/errors.ts';
import { isoToSlackTs, slackTsToIso } from '../sources/slackTime.ts';
import type { PipelineDeps } from './context.ts';
import { observeThread } from '../sources/subjects.ts';
import { createDiscovery, hasRepliesAfterWindow, repliesInWindow } from './discovery.ts';
import { extractDiscussions, judgeDiscussions, readDiscussions } from './discussions.ts';
import { draftImpact, loadComponent, loadPull, matchImpact, type AnalyzedComponent, type AnalyzedPull } from './impact.ts';
import { createRunRegistry, type ActiveRun } from './runs.ts';

const rank = { high: 0, medium: 1, relevance_uncertain: 2, excluded: 3 };

export function createPipeline(deps: PipelineDeps) {
  const registry = createRunRegistry({ ...deps, retainMinutes: deps.limits.runs.retainFinishedMinutes });
  const discovery = createDiscovery(deps);
  const githubConfig = deps.sources.github;
  const identities = deps.roster.identities.fixture;

  async function tasks(personaId: string) {
    const identity = identities[personaId];
    const assigned = identity ? await deps.github.listIssuesAssignedTo(identity.githubLogin) : [];
    return assigned.filter((issue) => issue.state === 'open').sort((a, b) => a.number - b.number);
  }

  async function catchup(run: ActiveRun, taskId: number) {
    const { components } = deps.queries.getTaskContext(taskId);
    if (components.length === 0) {
      run.limitedContext = true;
      const id = limitedCardIdFor(taskId);
      run.cardIds.push(id);
      run.snapshot.cards = [...deps.queries.getCards(run.personaId, taskId, [id], deps.clock.now())];
    }
    run.stage('reading_sources');
    const { since, until } = run.snapshot.window;
    const sources = components.length === 0 ? null : await Promise.all([
      (async () => {
        try {
          return (await deps.github.listPullsUpdatedSince(since)).filter((pr) => pr.updatedAt <= until).map((pr) => pr.number);
        } catch (error) {
          if (classifySourceError(error) === null) throw error;
          run.reasons.add('github_unreachable');
          return [];
        }
      })(),
      discovery.forRun(run),
    ]);
    const numbers = sources?.[0] ?? [];
    run.stage('reading_pr_diffs');
    const pulls: AnalyzedPull[] = [];
    for (const number of numbers) {
      const pull = await loadPull(deps, run, number);
      if (pull) pulls.push(pull);
    }
    run.stage('matching_component');
    const componentFiles: AnalyzedComponent[] = [];
    if (pulls.length > 0) {
      for (const component of components) {
        const loaded = await loadComponent(deps, run, component);
        if (loaded) componentFiles.push(loaded);
      }
    }
    const matches = pulls.flatMap((pull) => componentFiles.flatMap((component) => matchImpact(pull, component) ?? []));
    matches.sort((a, b) => rank[a.relevance.label] - rank[b.relevance.label]);
    const candidates = [...new Set(matches.map((match) => match.pull))];
    // Resolve allowlisted PR thread references before cards are projected for availability.
    const threads = sources ? await readDiscussions(deps, run, sources[1], candidates.flatMap((candidate) => candidate.referencedThreads)) : [];
    run.stage('drafting_impact');
    for (const match of matches) await draftImpact(deps, run, match);
    run.stage('checking_decisions');
    const extracted = await extractDiscussions(deps, run, threads, {
      endpoints: components.flatMap((component) => component.endpoints),
      componentNames: components.map((component) => component.name),
      prs: candidates.map((candidate) => ({ ...candidate.pull, referencedThreads: candidate.referencedThreads, changedIdentifiers: changedIdentifiers(candidate.diff) })),
    });
    await judgeDiscussions(deps, run, candidates, extracted);
    run.check();
    run.snapshot.cards = [...deps.queries.getCards(run.personaId, taskId, run.cardIds, deps.clock.now())];
  }

  return {
    tasks,
    async taskList(personaId: string) {
      const assigned = await tasks(personaId);
      const mappings = new Map(deps.queries.listMappings(personaId, deps.clock.now()).map((mapping) => [mapping.id, mapping]));
      return {
        tasks: assigned.map((issue) => {
          const cursor = deps.queries.getCursor(personaId, issue.number);
          const components = deps.queries.getTaskContext(issue.number).components;
          return {
            id: issue.number, title: issue.title, url: deps.urls.issue(issue.number),
            components: components.map((c) => ({ id: c.id, name: c.name, status: mappings.get(c.id)!.status })),
            windowStart: cursor?.windowStart ?? null, lastCatchupAt: cursor?.lastCatchupAt ?? null,
          };
        }),
        repo: { owner: githubConfig.owner, name: githubConfig.repo },
        epoch: deps.queries.getSettings().epoch,
      };
    },
    startCatchup: (personaId: string, taskId: number, since?: string) => registry.start(personaId, taskId, 'catchup', since, (run) => catchup(run, taskId)),
    startScan: (personaId: string, since?: string) => registry.start(personaId, null, 'scan', since, async (run) => {
      const threads = await readDiscussions(deps, run, await discovery.forRun(run));
      run.stage('extracting_decisions');
      const result = await extractDiscussions(deps, run, threads);
      run.snapshot.scan = { threadsRead: threads.length, decisionsFound: result.found };
    }, discovery.scanSince(personaId)),
    snapshot: registry.snapshot,
    reset() {
      registry.reset();
      discovery.reset();
    },
    close: registry.close,
    async updates(since: string, until = deps.clock.now()) {
      const epoch = deps.queries.getSettings().epoch;
      const [listed, discussion] = await Promise.all([deps.github.listPullsUpdatedSince(since), discovery.read(since, until)]);
      const prs = [];
      for (const summary of listed) {
        if (summary.updatedAt > until) continue;
        const pr = await deps.github.getPull(summary.number);
        const author = deps.roster.personas.find((persona) => identities[persona.id]?.githubLogin === pr.authorLogin);
        prs.push({
          number: pr.number, title: pr.title, url: deps.urls.pullRequest(pr.number), state: pr.state,
          headSha: pr.headSha, baseRef: pr.baseRef, updatedAt: pr.updatedAt, authorName: author?.displayName ?? pr.authorLogin,
          stateLabel: prStateLabelRef({ prState: pr.state, baseRef: pr.baseRef, defaultBranch: githubConfig.defaultBranch }),
        });
      }
      const threads = [];
      const upper = isoToSlackTs(until);
      for (const thread of discussion.threads) {
        let { latestReply, replyCount } = thread;
        if (hasRepliesAfterWindow(thread, until)) {
          const read = await observeThread(deps.slack, thread.channelId, thread.rootTs, { maxPages: deps.limits.slack.pageCapPerRun, before: upper });
          if (read.kind !== 'observed') continue;
          if (!thread.createdInWindow && repliesInWindow(read.messages, since, until).length === 0) continue;
          const replies = read.messages.slice(1);
          latestReply = replies.at(-1)?.ts ?? null;
          replyCount = replies.length;
        }
        threads.push({
          channel: { id: thread.channelId, name: deps.sources.slack.channels.find((ch) => ch.id === thread.channelId)!.name },
          ref: { kind: 'slack_thread', channel: thread.channelId, rootTs: thread.rootTs },
          url: deps.urls.slackPermalink(thread.channelId, thread.rootTs),
          startedAt: slackTsToIso(thread.rootTs), latestReplyAt: latestReply ? slackTsToIso(latestReply) : null, replyCount,
        });
      }
      return { window: { since, until }, prs, epoch, threads };
    },
  };
}
export type Pipeline = ReturnType<typeof createPipeline>;
