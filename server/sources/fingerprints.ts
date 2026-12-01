// Normalization and fingerprints (plan §8 step 5; design §4 `source_observation`, §9 item 4; R2-3, OV-1,
// OV4-12, OV5-10). A fingerprint is a SHA-256 over canonical JSON of the subject's normalized content:
//   thread    — every message (root first): its time relative to the root, author, text, an edited
//               flag, reactions (sorted), and whether it is a deletion placeholder
//   PR        — head SHA, title, body, state, base branch and the files patch
//   component — the component's paths with their blob SHAs at default-branch head (null = missing)
// None depends on an absolute time, so a fixture fingerprint precomputed by the fixture tools (A-7)
// still matches after a reset at any time (E-9).
import type { PullDetail, PullFile, SlackMessage, TreeEntry } from './ports.ts';
import { notImplemented } from './stub.ts';

/** Slack's placeholder for a deleted root that still has replies. Provisional until E-1. */
export const DELETED_PLACEHOLDER_SUBTYPE = 'tombstone';

export function isDeletedPlaceholder(message: SlackMessage): boolean {
  return message.subtype === DELETED_PLACEHOLDER_SUBTYPE;
}

export interface NormalizedMessage {
  /** Seconds after the root, then the six-digit ts suffix ("0.000100" for the root itself). */
  readonly at: string;
  readonly user: string;
  readonly text: string;
  readonly edited: boolean;
  readonly deleted: boolean;
  readonly reactions: ReadonlyArray<{ readonly name: string; readonly users: readonly string[] }>;
}

/** A thread's messages in ts order with times relative to the root. */
export function normalizeThread(_messages: readonly SlackMessage[]): NormalizedMessage[] {
  return notImplemented('normalizeThread');
}

export function threadFingerprint(_messages: readonly SlackMessage[]): string {
  return notImplemented('threadFingerprint');
}

export function prFingerprint(_pull: PullDetail, _files: readonly PullFile[]): string {
  return notImplemented('prFingerprint');
}

export interface ComponentFile {
  readonly path: string;
  /** null: the path is missing at head (positive evidence: the mapping is outdated, V-25). */
  readonly blobSha: string | null;
}

/** A component's files at a tree: each mapped path's blob, or every file under a mapped directory. */
export function componentFiles(_paths: readonly string[], _tree: readonly TreeEntry[]): ComponentFile[] {
  return notImplemented('componentFiles');
}

export function componentFingerprint(_files: readonly ComponentFile[]): string {
  return notImplemented('componentFingerprint');
}
