// Test doubles for the rules/ functions WP2 implements (availability, isMaterialChange, decisionFlags,
// linkFlags). They follow the frozen docstrings and design §4/§9 closely enough for command tests;
// a test that needs a specific outcome overrides one with mockReturnValue / mockImplementation.
// Each command test file wires them in with vi.mock (see mocks.ts).
import { vi } from 'vitest';
import type { Availability, DecisionFlag, LinkFlag } from '#shared/enums.ts';
import type { CitedSubject } from '../../server/rules/availability.ts';
import type { DecisionFlagInput } from '../../server/rules/decisionFlags.ts';
import type { LinkFlagInput } from '../../server/rules/linkFlags.ts';
import type { ReadingFacts } from '../../server/rules/materiality.ts';

export function availabilityReference(subjects: readonly CitedSubject[], now: string, ttlMinutes: number): Availability {
  let expired = false;
  for (const s of subjects) {
    if (s === null) return 'unavailable';
    if (s.deletedAt !== null) continue;
    if (s.lastCheckedAt === null) return 'unavailable';
    if (s.lastFailedAt !== null && s.lastFailedAt > s.lastCheckedAt) return 'unavailable';
    if (Date.parse(now) - Date.parse(s.lastCheckedAt) > ttlMinutes * 60_000) expired = true;
  }
  return expired ? 'expired' : 'available';
}

export function isMaterialChangeReference(previous: ReadingFacts, next: ReadingFacts): boolean {
  const set = (f: ReadingFacts) => f.evidence.map((e) => `${e.ts}:${e.role}`).sort().join(',');
  return previous.summary !== next.summary || previous.aiStatus !== next.aiStatus || set(previous) !== set(next);
}

export function decisionFlagsReference(input: DecisionFlagInput): DecisionFlag[] {
  if (input.humanStatus !== null && input.currentIsMateriallyNewer) {
    return [input.humanStatus === 'confirmed' ? 'changed_since_confirmed' : 'changed_since_reviewed'];
  }
  const observed = input.observedDigests;
  if (observed !== null && Object.entries(input.boundDigests).some(([ts, d]) => observed[ts] !== d)) return ['changed_since_analysis'];
  return [];
}

export function linkFlagsReference(input: LinkFlagInput): LinkFlag[] {
  const flags: LinkFlag[] = [];
  if ((input.state === 'confirmed' || input.state === 'rejected') && input.decisionChangedSinceDecided) flags.push('decision_changed');
  const ai = input.aiJudgment;
  if (
    input.state === 'rejected' &&
    ai !== null &&
    ai.onCurrentDecisionVersion &&
    ai.scoresSuggestion &&
    ai.judgedHeadSha !== null &&
    ai.judgedHeadSha === input.currentHeadSha &&
    input.currentHeadSha !== input.rejectedAtHeadSha
  ) {
    flags.push('pr_changed_since_rejected');
  }
  if (input.explicitReferenceWithUnrelated) flags.push('signals_disagree');
  return flags;
}

export const availability = vi.fn(availabilityReference);
export const isMaterialChange = vi.fn(isMaterialChangeReference);
export const decisionFlags = vi.fn(decisionFlagsReference);
export const linkFlags = vi.fn(linkFlagsReference);

/** Restore every double to its reference implementation (call in beforeEach). */
export function resetRuleDoubles(): void {
  availability.mockReset().mockImplementation(availabilityReference);
  isMaterialChange.mockReset().mockImplementation(isMaterialChangeReference);
  decisionFlags.mockReset().mockImplementation(decisionFlagsReference);
  linkFlags.mockReset().mockImplementation(linkFlagsReference);
}
