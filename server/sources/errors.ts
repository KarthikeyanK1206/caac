// Error mapping (plan §8 step 6; design §4 `source_observation`, §5 stage 2, §10; X1, X7, X9).
//
// **Provisional until E-1** (plan §7.2): the Slack codes below are the ones design §4 and §5 expect.
// E-1 records Slack's real responses for a deleted lone root, a deleted root with replies, a deleted
// reply and a channel the bot was removed from; the table is then updated and this marker removed.
//
// Outcomes for the pipeline:
//   deleted  — a thread- or message-level "not found": positive evidence of deletion; sets deleted_at,
//              counts as read and never makes a run Partial (X7, X9)
//   failed   — channel-level and access errors, 429s, timeouts and anything unknown: an ordinary
//              failure (sets last_failed_at; Partial for a window thread), never a deletion (X7)
//   page_cap — the per-run page cap: Partial upstream, with the continuation (R2-6)
import { GitHubSourceError, SlackSourceError, type GitHubErrorKind, type SlackErrorKind } from './ports.ts';
import { notImplemented } from './stub.ts';

/** True until E-1's recorded responses replace the expected codes below (plan §7.2). */
export const SLACK_ERROR_TAXONOMY_PROVISIONAL = true;

/** Our own code for the per-run page cap (not a Slack code). */
export const PAGE_CAP_CODE = 'page_cap';

/** Slack error codes by kind. Provisional until E-1. Unknown codes are failures (`transient`), never deletions. */
export const SLACK_ERROR_CODES: Readonly<Record<string, SlackErrorKind>> = {};

export function slackErrorKind(_code: string): SlackErrorKind {
  return notImplemented('slackErrorKind');
}

export function slackError(_code: string, _message?: string): SlackSourceError {
  return notImplemented('slackError');
}

/** A Slack Web API failure given as an HTTP status (429 has no `error` body field). */
export function slackErrorFromHttpStatus(_status: number): SlackSourceError {
  return notImplemented('slackErrorFromHttpStatus');
}

/** A GitHub REST failure by HTTP status; a 403 with no remaining rate limit is a rate limit, not auth. */
export function githubErrorFromHttpStatus(_status: number, _opts?: { readonly rateLimitRemaining?: number | null }): GitHubSourceError {
  return notImplemented('githubErrorFromHttpStatus');
}

export function githubErrorKind(_status: number, _opts?: { readonly rateLimitRemaining?: number | null }): GitHubErrorKind {
  return notImplemented('githubErrorKind');
}

export type SourceOutcome = 'deleted' | 'failed' | 'page_cap';

export interface SourceFailure {
  readonly outcome: SourceOutcome;
  readonly port: 'slack' | 'github';
  readonly kind: SlackErrorKind | GitHubErrorKind;
  /** The provider's code verbatim (or ours: page_cap, not_whitelisted). */
  readonly code: string;
}

/** Maps a source error to its pipeline outcome; null for anything that isn't a source error (rethrow it). */
export function classifySourceError(_error: unknown): SourceFailure | null {
  return notImplemented('classifySourceError');
}
