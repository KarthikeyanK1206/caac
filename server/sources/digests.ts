// Evidence digests (plan §8 step 5; C5, V3, OV5-4, X9). SHA-256 over canonical JSON; never text in storage.
//
// - Per-message digest: the message as evidence: author, text and reactions (a "reaction" evidence role
//   cites a message's reactions). It contains no timestamp and no message ID, so the baseline's
//   precomputed digests (A-7) hold after a reset at any time (wp0-completion-note §3.2 item 5).
// - messageDigests(): ts → digest for a read thread. A deleted message has no entry: a deleted reply is
//   missing from the read, and a deleted root's placeholder is skipped, so "Deleted in Slack" is derived
//   from absence either way (X9).
// - Hunk and line-range digests: content only; callers pair them with the path and index.
import type { SlackMessage } from './ports.ts';
import { notImplemented } from './stub.ts';

export function messageDigest(_message: SlackMessage): string {
  return notImplemented('messageDigest');
}

/** Message ts → digest for every message of a read thread except deletion placeholders. */
export function messageDigests(_messages: readonly SlackMessage[]): Record<string, string> {
  return notImplemented('messageDigests');
}

/** GitHub's bare `@@` hunks of a file patch, each with its lines (incl. "\ No newline at end of file"). */
export function splitHunks(_patch: string): string[] {
  return notImplemented('splitHunks');
}

export function hunkDigest(_hunk: string): string {
  return notImplemented('hunkDigest');
}

/** Digest of lines start..end (1-based, inclusive) of a file; null when the range is outside the file. */
export function lineRangeDigest(_content: string, _start: number, _end: number): string | null {
  return notImplemented('lineRangeDigest');
}
