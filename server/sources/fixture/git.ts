// Git-shaped helpers for the fixture GitHub adapter (and the fixture tools, WP7): blob SHAs as Git
// computes them, GitHub-style bare `@@` patches with their line counts, and deterministic synthetic
// commit SHAs for timeline pushes and merges.
import { notImplemented } from '../stub.ts';

/** Git's blob SHA-1: sha1("blob <byte length>\0<content>"). */
export function gitBlobSha(_content: string): string {
  return notImplemented('gitBlobSha');
}

export interface GeneratedPatch {
  /** Bare `@@` hunks as GitHub's files API returns them; null when nothing changed. */
  readonly patch: string | null;
  readonly additions: number;
  readonly deletions: number;
}

/** The patch from `before` to `after` (null = the file doesn't exist on that side), 3 lines of context. */
export function generatePatch(_before: string | null, _after: string | null): GeneratedPatch {
  return notImplemented('generatePatch');
}

/** A deterministic 40-hex commit SHA for a synthetic commit described by `parts`. */
export function syntheticCommitSha(_parts: unknown): string {
  return notImplemented('syntheticCommitSha');
}
