// Derived link flags (design §4 `pr_link` notes; V5, X2, OV6-5, V12, DR4-1). Pure.
// WP2 implements; WP0 fixes the signature.
import type { LinkFlag, VisibleLinkState } from '#shared/enums.ts';
import { notImplemented } from './stub.ts';

export interface LinkFlagInput {
  readonly state: VisibleLinkState;
  /** A materially different decision version replaced the one the link was decided on (V5). */
  readonly decisionChangedSinceDecided: boolean;
  readonly rejectedAtHeadSha: string | null;
  readonly currentHeadSha: string | null;
  /** The AI's latest judgment of this decided pair (ai_* columns; OV6-5). */
  readonly aiJudgment: {
    readonly onCurrentDecisionVersion: boolean;
    readonly judgedHeadSha: string | null;
    readonly scoresSuggestion: boolean;
  } | null;
  /** E present while S = unrelated: High with "signals disagree" (V12). */
  readonly explicitReferenceWithUnrelated: boolean;
}

export function linkFlags(_input: LinkFlagInput): LinkFlag[] {
  return notImplemented('linkFlags', 'WP2');
}
