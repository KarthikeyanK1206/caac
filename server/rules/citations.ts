// Receiver-traced citations (design §6 citations; C4, D20, INV-09, FR-IE-03). Pure.
import type { Citation } from '#shared/dto/cards.ts';
import type { EvidenceRef } from '#shared/evidence.ts';
import { notImplemented } from './stub.ts';

export interface ComponentFile {
  readonly path: string;
  readonly content: string;
  readonly blobSha: string;
}

export interface CitationInput {
  readonly files: readonly ComponentFile[];
  /** The component commit inspected (default-branch head), which may differ from the PR head. */
  readonly componentSha: string;
  /** The mapping's response identifiers for the endpoint (variable or hook names, D20). */
  readonly responseIdentifiers: readonly string[];
  /** Changed field paths to look for ("user_name", "address.city", "items[].id"). */
  readonly fields: readonly string[];
}

/** Shaped like the card's `uncertainReads[]` entry: a read on another receiver, or a comment/string/bare match. */
export interface UncertainReadFact {
  readonly field: string;
  readonly receiver: string | null;
  readonly path: string;
  readonly line: number;
  readonly ref: EvidenceRef;
}

export interface CitationResult {
  readonly citations: Citation[];
  readonly uncertainReads: UncertainReadFact[];
}

export function findCitations(_input: CitationInput): CitationResult {
  return notImplemented('findCitations', 'WP2');
}

/** The excerpt sent with a citation: its lines plus `contextLines` on each side (rules.json). */
export function excerptRange(_citation: { readonly startLine: number; readonly endLine: number }, _totalLines: number, _contextLines: number): { start: number; end: number } {
  return notImplemented('excerptRange', 'WP2');
}
