// Pair-wide link signals and the shared confidence (design §6 R2-15, V12, UD-18; PC §4.5; NFR-TR-04,
// FR-DL-06, HA-18, UD-29). Pure.
import type { CardLinkSignal, JudgeAgreement, LinkConfidence, PairLinkSignal } from '#shared/enums.ts';
import type { OperationRef } from './contractDiff.ts';
import { notImplemented } from './stub.ts';

export interface PairSignals {
  readonly explicitReference: boolean;
  readonly endpointOverlap: boolean;
  readonly timing: boolean;
  /** judge_link's agreement; null when not judged (S counts only for `implements`). */
  readonly agreement: JudgeAgreement | null;
}

export interface LinkScore {
  /** null: no suggestion. */
  readonly confidence: LinkConfidence | null;
  readonly signals: PairLinkSignal[];
  /** E with S = unrelated: High with the "signals disagree" flag (V12). */
  readonly signalsDisagree: boolean;
  /** SM-2 event for a pair that isn't decided: scored, judged_unrelated (UD-29) or judged_no_suggestion. */
  readonly outcome: 'scored' | 'judged_unrelated' | 'judged_no_suggestion';
}

export function linkConfidence(_signals: PairSignals): LinkScore {
  return notImplemented('linkConfidence', 'WP2');
}

export interface ExplicitReferenceInput {
  readonly decisionId: string | null;
  readonly channelId: string;
  readonly rootTs: string;
  /** Every message ts in the thread (a permalink may point at a reply). */
  readonly messageTs: readonly string[];
  readonly pr: {
    readonly title: string;
    readonly body: string;
    /** Threads referenced by permalinks in the title and body (the PR observation's referenced_threads). */
    readonly referencedThreads: ReadonlyArray<{ readonly channelId: string; readonly rootTs: string }>;
  };
}

export function explicitReferenceSignal(_input: ExplicitReferenceInput): boolean {
  return notImplemented('explicitReferenceSignal', 'WP2');
}

export interface EndpointOverlapInput {
  /** The decision's mentioned identifiers, already verified verbatim in the thread (extract_decisions). */
  readonly mentionedIdentifiers: readonly string[];
  readonly changedOperations: readonly OperationRef[];
  readonly changedIdentifiers: readonly string[];
}

export function endpointOverlapSignal(_input: EndpointOverlapInput): boolean {
  return notImplemented('endpointOverlapSignal', 'WP2');
}

export interface TimingInput {
  readonly pr: { readonly createdAt: string; readonly updatedAt: string };
  readonly thread: { readonly firstAt: string; readonly lastAt: string };
  /** rules.json link.timingWindowDays. */
  readonly windowDays: number;
}

export function timingSignal(_input: TimingInput): boolean {
  return notImplemented('timingSignal', 'WP2');
}

/** The card's signals: the pair-wide ones plus this task's cited field use (C), which never changes the score. */
export function cardLinkSignals(_pair: readonly PairLinkSignal[], _citedFieldUse: boolean): CardLinkSignal[] {
  return notImplemented('cardLinkSignals', 'WP2');
}
