// The only commands the pipeline may call (design §3: beginRun, installObservation, submitSuggestions,
// finishRun; V-13, R2-4). The pipeline imports this file and nothing else from commands/; the
// composition root passes it a PipelineCommands object. WP4 implements; WP0 fixes the signatures.
import type { Clock } from '#shared/clock.ts';
import type {
  AiStatus,
  AppMode,
  EvidenceRole,
  ImpactUncertainReason,
  JudgeAgreement,
  LinkConfidence,
  NextAction,
  PairLinkSignal,
  PrState,
  RelevanceLabel,
  RelevanceSignal,
  RunKind,
  SubjectKind,
  Variant,
  WindowKind,
} from '#shared/enums.ts';
import type { ChangedElement, Citation } from '#shared/dto/cards.ts';
import type { CursorInput } from '../rules/sm/sm6-session.ts';
import type { Store } from '../store/db.ts';
import { notImplemented, type CommandResult } from './result.ts';

export interface SubjectRef {
  readonly kind: SubjectKind;
  /** slack_thread: `<channelId>:<rootTs>`; pr: the PR number; component: the component ID. */
  readonly id: string;
}

// ── beginRun ──────────────────────────────────────────────────────────────────────────────────────
export interface BeginRunInput {
  readonly runId: string;
  readonly personaId: string;
  readonly taskId: number | null;
  readonly kind: RunKind;
  readonly windowKind: WindowKind;
  /** The custom range start, or null for the automatic window. */
  readonly customSince: string | null;
  /** The fixed upper bound captured at admission. */
  readonly upperBound: string;
  readonly epoch: number;
  readonly mode: AppMode;
  readonly variant: Variant;
}

/**
 * What admission captures, read in the same transaction that resolves the window (design §5):
 * `since` = custom ?? catchup_state.window_start ?? persist(now − default window) (V-17), and for a
 * catch-up each component's mapping_version and the task's component-set digest (OV-7, K-7), which
 * submitSuggestions and finishRun later compare.
 */
export interface BeginRunResult {
  readonly since: string;
  readonly captured: { readonly mappingVersions: Readonly<Record<string, number>>; readonly componentSetDigest: string } | null;
}

// ── installObservation ───────────────────────────────────────────────────────────────────────────
export type ObservationOutcome =
  | {
      readonly kind: 'observed';
      readonly fingerprint: string;
      /** The observation number current when the fetch began; null if none existed (OV4-11). */
      readonly expectedObservationNo: number | null;
      readonly messageDigests?: Readonly<Record<string, string>>;
      readonly prState?: PrState;
      readonly baseRef?: string;
      readonly referencedThreads?: ReadonlyArray<{ readonly channelId: string; readonly rootTs: string }>;
    }
  /** Sets last_failed_at on the current observation; changes nothing else (W2). */
  | { readonly kind: 'failed'; readonly code: string }
  /** A thread- or message-level Slack "not found": sets deleted_at, counts as read (X7, X9). */
  | { readonly kind: 'deleted'; readonly code: string }
  /** A pinned-revision read records only its outcome, never a fingerprint (OV5-5). */
  | { readonly kind: 'pinned_read'; readonly ok: boolean };

export interface InstallObservationInput {
  readonly subject: SubjectRef;
  readonly epoch: number;
  readonly outcome: ObservationOutcome;
}

export interface InstallObservationResult {
  /** installed: new current observation; reused: identical fingerprint (V1-A); refused: the subject moved on (OV4-11); recorded: an outcome only. */
  readonly status: 'installed' | 'reused' | 'refused' | 'recorded';
  readonly observationId: number | null;
  readonly observationNo: number | null;
}

// ── submitSuggestions (actor = system; one transaction per completed card) ────────────────────────
export interface CapturedState {
  readonly observations: ReadonlyArray<{ readonly subject: SubjectRef; readonly observationNo: number }>;
  readonly mappingVersions: Readonly<Record<string, number>>;
  /** The task's component-set digest captured at admission (OV-7, K-7); null for a scan. */
  readonly componentSetDigest: string | null;
}

export interface AssessmentSuggestion {
  readonly prNumber: number;
  readonly componentId: string;
  readonly factKey: string;
  readonly prHeadSha: string;
  readonly mappingVersion: number;
  readonly status: 'ready' | 'failed';
  readonly relevance: { readonly label: RelevanceLabel; readonly signals: readonly RelevanceSignal[] };
  readonly changedElements: readonly Omit<ChangedElement, 'label'>[];
  readonly citations: readonly Citation[];
  readonly uncertainReasons: readonly ImpactUncertainReason[];
  readonly explanation: string | null;
  readonly nextActions: readonly NextAction[];
  readonly promptVersion: string;
  readonly model: string;
  readonly prObservationNo: number;
}

export interface DecisionReading {
  readonly channelId: string;
  readonly rootTs: string;
  readonly summary: string;
  readonly aiStatus: AiStatus;
  readonly evidence: ReadonlyArray<{ readonly ts: string; readonly role: EvidenceRole; readonly digest: string }>;
  readonly threadObservationNo: number;
  readonly promptVersion: string;
}

/**
 * One successful judgment of a (current decision version, PR) pair. Failed or skipped judgments are not
 * submitted, so they change nothing (UD-29). `no_suggestion` carries judge_link's agreement: only
 * `unrelated` moves a Suggested link to the hidden not_suggested (UD-29); decided links record every
 * outcome in ai_* only (W-3).
 */
export interface LinkJudgment {
  readonly channelId: string;
  readonly rootTs: string;
  readonly prNumber: number;
  readonly prHeadSha: string;
  readonly outcome:
    | { readonly kind: 'scored'; readonly confidence: LinkConfidence; readonly signals: readonly PairLinkSignal[]; readonly rationale: string }
    | { readonly kind: 'no_suggestion'; readonly agreement: JudgeAgreement };
}

export interface SuggestionBatch {
  readonly runId: string;
  readonly personaId: string;
  readonly taskId: number | null;
  readonly captured: CapturedState;
  readonly assessments: readonly AssessmentSuggestion[];
  readonly decisionReadings: readonly DecisionReading[];
  readonly linkJudgments: readonly LinkJudgment[];
  /** Positive evidence only: a mapped path missing at head (SM-5, V-25). */
  readonly mappingsOutdated: ReadonlyArray<{ readonly componentId: string; readonly reason: string }>;
}

export interface SubmitSuggestionsInput {
  readonly actor: 'system';
  readonly epoch: number;
  readonly batch: SuggestionBatch;
}

export interface SubmitSuggestionsResult {
  /** false: the batch was discarded by compare-and-swap and the run must end Partial (V1-A). */
  readonly applied: boolean;
  readonly discardReason: 'observation_moved' | 'mapping_changed' | 'component_set_changed' | null;
  readonly assessmentIds: readonly number[];
}

// ── finishRun ─────────────────────────────────────────────────────────────────────────────────────
export interface FinishRunInput {
  readonly runId: string;
  readonly personaId: string;
  readonly taskId: number | null;
  readonly epoch: number;
  readonly status: 'ready' | 'partial' | 'failed' | 'superseded' | 'aborted';
  readonly cursor: Omit<CursorInput, 'status'>;
  readonly coverage: { readonly slackThreadsSince: string | null; readonly knownThreads: { readonly refreshed: number; readonly total: number } | null };
  /** The newest catch-up's ordered card IDs and pinned assessments (R2-8); null for scan/explain. */
  readonly view: { readonly cardIds: readonly string[]; readonly pinnedAssessmentIds: readonly number[] } | null;
  /** An explain run updates only its card's pinned assessment, and only if last_run_id still equals the catch-up it came from (OV-8, K-13). */
  readonly explainPin: { readonly catchupRunId: string; readonly cardId: string; readonly assessmentId: number } | null;
  readonly stageTimingsMs: Readonly<Record<string, number>>;
  readonly totals: Readonly<Record<string, number>>;
}

export interface FinishRunResult {
  readonly cursorMovedTo: string | null;
  /** false when a newer catch-up for persona × task owns the saved view (compare-and-swap on last_run_id). */
  readonly viewSaved: boolean;
}

export interface PipelineCommands {
  beginRun(input: BeginRunInput): CommandResult<BeginRunResult>;
  installObservation(input: InstallObservationInput): CommandResult<InstallObservationResult>;
  submitSuggestions(input: SubmitSuggestionsInput): CommandResult<SubmitSuggestionsResult>;
  finishRun(input: FinishRunInput): CommandResult<FinishRunResult>;
}

export function createPipelineCommands(_store: Store, _clock: Clock): PipelineCommands {
  return {
    beginRun: () => notImplemented('beginRun', 'WP4'),
    installObservation: () => notImplemented('installObservation', 'WP4'),
    submitSuggestions: () => notImplemented('submitSuggestions', 'WP4'),
    finishRun: () => notImplemented('finishRun', 'WP4'),
  };
}
