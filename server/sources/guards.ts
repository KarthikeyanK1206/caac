// Source guards (plan §8 step 3; FR-SRC-03, NFR-PR-01 with UD-17, UD-24 and UD-26; S-3).
//
// - The whitelist guard refuses a channel or repo that isn't whitelisted **before any call**, so S-3's
//   channel is never fetched. A refused channel is a `channel_or_access` failure (code `not_whitelisted`):
//   the item shows "Evidence unavailable", never "Deleted in Slack" (X7).
// - The window guard enforces NFR-PR-01 per run: reads inside the window, plus the bounded exceptions:
//   thread starts up to 30 days before the window in whitelisted channels (UD-17), known decision
//   threads, allowlisted threads referenced by candidate PRs (UD-17), and tracked PRs re-read outside
//   the window (UD-24, UD-26). An out-of-window read is a pipeline bug, so it throws SourceGuardError,
//   which classifySourceError doesn't treat as a source failure.
import type { SourceBlock } from '#shared/config.ts';
import type { GitHubPort, SlackPort } from './ports.ts';
import { notImplemented } from './stub.ts';

/** UD-17: thread starts at most 30 days before the window. A larger configured lookback is capped. */
export const MAX_LOOKBACK_DAYS = 30;

/** Our code for a refusal by the whitelist guard (not a Slack or GitHub code). */
export const NOT_WHITELISTED_CODE = 'not_whitelisted';

export type GuardReason = 'repo_not_whitelisted' | 'outside_window' | 'host_not_allowlisted' | 'invalid_url_part';

/** A guard refused a read or a URL. Never a source failure: the caller asked for something it may not have. */
export class SourceGuardError extends Error {
  readonly reason: GuardReason;
  constructor(reason: GuardReason, message: string) {
    super(message);
    this.name = 'SourceGuardError';
    this.reason = reason;
  }
}

export interface Whitelist {
  isChannelAllowed(channelId: string): boolean;
  isRepoAllowed(owner: string, repo: string): boolean;
  readonly repo: { readonly owner: string; readonly repo: string };
  /** `<workspace>.slack.com`, for permalinks and referenced-thread extraction. */
  readonly workspaceDomain: string;
}

export function createWhitelist(_block: SourceBlock): Whitelist {
  return notImplemented('createWhitelist');
}

/** A Slack port that refuses non-whitelisted channels with zero calls to `port`. */
export function guardSlackPort(_port: SlackPort, _whitelist: Whitelist): SlackPort {
  return notImplemented('guardSlackPort');
}

/**
 * A GitHub port for `target`, created only if `target` is the whitelisted repo; otherwise
 * SourceGuardError('repo_not_whitelisted') and `create` is never called (zero calls).
 */
export function guardGitHubPort(_target: { readonly owner: string; readonly repo: string }, _whitelist: Whitelist, _create: () => GitHubPort): GitHubPort {
  return notImplemented('guardGitHubPort');
}

export interface ThreadId {
  readonly channelId: string;
  readonly rootTs: string;
}

export interface WindowGuardInput {
  /** The run's window (ISO); null for an evidence re-fetch outside a run (only known subjects). */
  readonly window: { readonly since: string; readonly upperBound: string } | null;
  /** limits.window.lookbackDays, capped at MAX_LOOKBACK_DAYS. */
  readonly lookbackDays: number;
  readonly whitelist: Whitelist;
  /** Known decision threads (queries/). */
  readonly knownThreads: Iterable<ThreadId>;
  /** PRs with a stored assessment or link the persona can see (UD-24, UD-26). */
  readonly trackedPrs: Iterable<number>;
}

export interface WindowGuard {
  /** A history read [oldest, latest) (Slack ts): whitelisted, from at most the lookback before `since`, up to the bound. */
  allowsHistory(channelId: string, range: { readonly oldest: string; readonly latest: string }): boolean;
  /** A whole-thread read: whitelisted and a window or lookback root, a known thread, or referenced by a candidate PR. */
  allowsThread(channelId: string, rootTs: string): boolean;
  /** Listing PRs updated since `since`: not earlier than the window. */
  allowsPullListing(since: string): boolean;
  /** A PR read: a candidate (listed in the window) or a tracked PR. */
  allowsPull(number: number): boolean;
  /** PRs the window listing returned become candidates. */
  admitCandidatePulls(numbers: Iterable<number>): void;
  /** Threads a candidate PR references; only allowlisted ones become readable (UD-17). */
  admitReferencedThreads(prNumber: number, threads: Iterable<ThreadId>): void;
}

export function createWindowGuard(_input: WindowGuardInput): WindowGuard {
  return notImplemented('createWindowGuard');
}

/**
 * Ports for one run that enforce `guard` before every call: an out-of-window read throws
 * SourceGuardError with zero calls. The window listing admits its PRs as candidates, and a candidate's
 * title and body admit the threads it references.
 */
export function guardPortsForRun(
  _ports: { readonly slack: SlackPort; readonly github: GitHubPort },
  _guard: WindowGuard,
  _whitelist: Whitelist,
): { readonly slack: SlackPort; readonly github: GitHubPort } {
  return notImplemented('guardPortsForRun');
}
