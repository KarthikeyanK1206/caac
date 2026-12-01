import type { Clock } from '#shared/clock.ts';
import type { LimitsConfig, RosterConfig, RulesConfig, SourceBlock } from '#shared/config.ts';
import type { CapturedState, ObservationOutcome, PipelineCommands, SubjectRef, SuggestionBatch } from '../commands/pipeline-api.ts';
import type { LlmGateway } from '../llm/gateway.ts';
import type { Queries } from '../queries/api.ts';
import type { RawCache } from '../sources/cache.ts';
import type { GitHubPort, SlackPort } from '../sources/ports.ts';
import type { UrlBuilders } from '../sources/urls.ts';
import type { ActiveRun } from './runs.ts';

export interface PipelineDeps {
  clock: Clock;
  limits: LimitsConfig;
  roster: RosterConfig;
  rules: RulesConfig;
  sources: SourceBlock;
  github: GitHubPort;
  slack: SlackPort;
  urls: UrlBuilders;
  cache: RawCache;
  queries: Queries;
  commands: PipelineCommands;
  llm: LlmGateway;
}

type ObservationRead = Omit<Extract<ObservationOutcome, { kind: 'observed' }>, 'expectedObservationNo'>
  | Extract<ObservationOutcome, { kind: 'failed' | 'deleted' }>;

export async function observe<T extends ObservationRead>(
  deps: PipelineDeps, run: ActiveRun, subject: SubjectRef, fetch: () => Promise<T>,
  options: { affectsWindow?: boolean; onDeleted?: () => void; include?: (value: T) => boolean; slackBefore?: string } = {},
): Promise<{ value: Extract<T, { kind: 'observed' }>; observationNo: number } | null> {
  run.check();
  const prior = deps.queries.getCurrentObservation(subject);
  const value = await fetch();
  run.check();
  if (options.include && !options.include(value)) return null;
  const before = options.slackBefore;
  if (value.kind === 'observed' && before && Object.keys(prior?.messageDigests ?? {}).some((ts) => ts >= before)) {
    run.reasons.add('newer_results_arrived');
    return null;
  }
  const outcome: ObservationOutcome = value.kind === 'observed' ? {
    kind: value.kind,
    fingerprint: value.fingerprint,
    expectedObservationNo: prior?.observationNo ?? null,
    ...(value.messageDigests ? { messageDigests: value.messageDigests } : {}),
    ...(value.prState ? { prState: value.prState } : {}),
    ...(value.baseRef ? { baseRef: value.baseRef } : {}),
    ...(value.referencedThreads ? { referencedThreads: value.referencedThreads } : {}),
  } : { kind: value.kind, code: value.code };
  const result = deps.commands.installObservation({ subject, epoch: run.snapshot.epoch, outcome });
  if (!result.ok || result.value.status === 'refused') {
    run.reasons.add('newer_results_arrived');
    return null;
  }
  if (value.kind === 'deleted') options.onDeleted?.();
  if (value.kind === 'failed' && options.affectsWindow !== false) run.reasons.add(subject.kind === 'slack_thread' ? 'slack_unreachable' : 'github_unreachable');
  if (value.kind !== 'observed' || result.value.observationNo === null) return null;
  return { value: value as Extract<T, { kind: 'observed' }>, observationNo: result.value.observationNo };
}

export function publish(
  deps: PipelineDeps, run: ActiveRun,
  changes: Partial<Pick<SuggestionBatch, 'assessments' | 'decisionReadings' | 'linkJudgments' | 'mappingsOutdated'>>,
  observations: CapturedState['observations'] = [],
) {
  run.check();
  const result = deps.commands.submitSuggestions({
    actor: 'system',
    epoch: run.snapshot.epoch,
    batch: {
      runId: run.snapshot.runId, personaId: run.personaId, taskId: run.snapshot.taskId,
      captured: { ...run.captured, observations },
      assessments: [], decisionReadings: [], linkJudgments: [], mappingsOutdated: [],
      ...changes,
    },
  });
  if (!result.ok || !result.value.applied) {
    run.reasons.add('newer_results_arrived');
    return null;
  }
  return result.value;
}
