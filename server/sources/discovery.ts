// Discovery primitives (plan §8 step 4; design §5 stage 2; R2-6, C3, V9, OV4-2, OV4-3, OV5-11, X1, X-5).
// The continuation registry and the Partial/coverage decisions are the pipeline's (WP5); these
// functions read, filter and order.
//
// - History: `history(oldest = since − lookback)`; a root counts when it was created at or after `since`
//   (even with no replies) or its `latest_reply` is at or after `since`.
// - Slices: the history range is split into fixed slices aligned to its start, read oldest slice first
//   within a per-run page budget. Slack returns a slice newest first, so the position inside a partly
//   read slice is the oldest ts read so far; resuming reads [slice.oldest, position).
// - Known threads: least recently attempted first (the later of last_checked_at and last_failed_at),
//   within the budget, so a thread that always fails doesn't starve the others (OV5-11).
// - Referenced threads: Slack permalinks in a PR's title and body, allowlisted or not (X-5).
import type { SlackMessage, SlackPort } from './ports.ts';
import type { SourceFailure } from './errors.ts';
import { notImplemented } from './stub.ts';

/** A history slice [oldest, latest), as Slack ts. */
export interface HistorySlice {
  readonly oldest: string;
  readonly latest: string;
}

/** The start of the history range: `since` minus the lookback (capped at 30 days, UD-17). ISO. */
export function historyStart(_sinceIso: string, _lookbackDays: number): string {
  return notImplemented('historyStart');
}

/** Fixed slices of `sliceHours` aligned to `startIso`; the last one ends at `endIso`. */
export function historySlices(_startIso: string, _endIso: string, _sliceHours: number): HistorySlice[] {
  return notImplemented('historySlices');
}

export interface PageBudget {
  readonly limit: number;
  readonly used: number;
  readonly exhausted: boolean;
  /** Takes one page; false (and nothing taken) once the limit is reached. */
  tryTake(): boolean;
}

/** One run's history page budget (limits.slack.pageCapPerRun), shared by every channel it reads. */
export function createPageBudget(_limit: number): PageBudget {
  return notImplemented('createPageBudget');
}

/** A slice to read; `before` resumes a partly read slice (read only messages older than it). */
export interface SliceRequest extends HistorySlice {
  readonly before?: string | null;
}

export type SliceOutcome =
  | { readonly slice: SliceRequest; readonly status: 'covered' }
  /** `position`: the oldest ts read; resume with `before = position`. */
  | { readonly slice: SliceRequest; readonly status: 'partial'; readonly position: string }
  | { readonly slice: SliceRequest; readonly status: 'unread' }
  | { readonly slice: SliceRequest; readonly status: 'failed'; readonly failure: SourceFailure };

export interface HistoryScan {
  /** Every message the pages returned, newest first within each slice. */
  readonly messages: readonly SlackMessage[];
  readonly slices: readonly SliceOutcome[];
  readonly pagesRead: number;
  /** The budget ran out before every slice was covered (Partial upstream, R2-6). */
  readonly pageCapHit: boolean;
  /** The first source failure, which stops this channel's scan; null if none. */
  readonly failure: SourceFailure | null;
}

/** Reads `slices` in order within `budget`; stops at the first failure or when the budget runs out. */
export async function scanHistory(_slack: SlackPort, _channelId: string, _slices: readonly SliceRequest[], _budget: PageBudget): Promise<HistoryScan> {
  return notImplemented('scanHistory');
}

export interface DiscoveredThread {
  readonly channelId: string;
  readonly rootTs: string;
  /** Created at or after `since` (else found by a reply at or after `since`, C3). */
  readonly createdInWindow: boolean;
  readonly replyCount: number;
  readonly latestReply: string | null;
}

/** Thread roots in the window: created at or after `since`, or with `latest_reply` at or after it (R2-6, C3). */
export function selectWindowThreads(_channelId: string, _messages: readonly SlackMessage[], _sinceIso: string): DiscoveredThread[] {
  return notImplemented('selectWindowThreads');
}

export interface KnownThread {
  readonly channelId: string;
  readonly rootTs: string;
  readonly lastCheckedAt: string | null;
  readonly lastFailedAt: string | null;
}

export interface KnownThreadSelection<T extends KnownThread> {
  readonly selected: readonly T[];
  readonly deferred: readonly T[];
  /** M in "known decision threads refreshed: N of M". */
  readonly total: number;
}

/** The least recently attempted known threads first, at most `budget` of them (V9, OV5-11). */
export function selectKnownThreads<T extends KnownThread>(_known: readonly T[], _budget: number): KnownThreadSelection<T> {
  return notImplemented('selectKnownThreads');
}

export interface ReferencedThread {
  readonly channelId: string;
  readonly rootTs: string;
}

/**
 * Threads referenced by Slack permalinks in the given texts (a PR's title and body) for the configured
 * workspace, allowlisted or not (X-5). A reply's permalink refers to its thread (`thread_ts`).
 * First-appearance order, without duplicates.
 */
export function extractReferencedThreads(_texts: readonly string[], _workspaceDomain: string): ReferencedThread[] {
  return notImplemented('extractReferencedThreads');
}

/** The root and every reply of a thread, page by page; more than `maxPages` pages is a page cap. */
export async function readWholeThread(_slack: SlackPort, _channelId: string, _rootTs: string, _maxPages: number): Promise<SlackMessage[]> {
  return notImplemented('readWholeThread');
}
