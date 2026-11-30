// Whether a new reading of a thread materially changes the decision (design §4 decision_version,
// R2-1, V3): the proposition, the status or the evidence set. Pure. WP2 implements; WP0 fixes the signature.
import type { AiStatus, EvidenceRole } from '#shared/enums.ts';
import { notImplemented } from './stub.ts';

export interface ReadingFacts {
  readonly summary: string;
  readonly aiStatus: AiStatus;
  readonly evidence: ReadonlyArray<{ readonly ts: string; readonly role: EvidenceRole; readonly digest: string }>;
}

export function isMaterialChange(_previous: ReadingFacts, _next: ReadingFacts): boolean {
  return notImplemented('isMaterialChange', 'WP2');
}
