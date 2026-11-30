// Read-only projections (design §3 `queries/`, R2-4, R2-9). Persona- and epoch-scoped (R2-11); queries
// may use rules/ (SM tables, availability; X-4) and never sources, llm or commands. http reads item DTOs
// here; the pipeline reads its run inputs here. WP4 implements; WP0 fixes the signatures.
import type { Clock } from '#shared/clock.ts';
import type { AppMode, PrState, QueueItemType, QueueTab, SubjectKind, Variant } from '#shared/enums.ts';
import type { AdminState } from '#shared/dto/admin.ts';
import type { Card } from '#shared/dto/cards.ts';
import type { DecisionDetail, DecisionListItem } from '#shared/dto/decisions.ts';
import type { LinkItem } from '#shared/dto/links.ts';
import type { MappingItem } from '#shared/dto/mappings.ts';
import type { ReviewQueueItem } from '#shared/dto/queue.ts';
import type { CatchupView } from '#shared/dto/runs.ts';
import { notImplemented } from './stub.ts';
import type { Store } from '../store/db.ts';

export interface AppSettings {
  readonly mode: AppMode;
  readonly variant: Variant;
  readonly epoch: number;
  readonly studyPersonaId: string | null;
}

export interface TaskComponent {
  readonly id: string;
  readonly name: string;
  readonly mappingVersion: number;
  readonly paths: readonly string[];
  readonly endpoints: ReadonlyArray<{ readonly method: string; readonly pathTemplate: string; readonly responseIdentifiers: readonly string[] }>;
  /** verified_version = mapping_version and not outdated (R2-16, K-2). */
  readonly verified: boolean;
  readonly outdated: boolean;
}

export interface TaskContext {
  readonly taskId: number;
  readonly components: readonly TaskComponent[];
  /** Digest of the task's component set (stands in for a task version, OV-7, K-7). */
  readonly componentSetDigest: string;
}

export interface CursorState {
  readonly windowStart: string | null;
  readonly lastCatchupAt: string | null;
  readonly lastRunId: string | null;
}

export interface ObservationRow {
  readonly id: number;
  readonly subjectKind: SubjectKind;
  readonly subjectId: string;
  readonly observationNo: number;
  readonly fingerprint: string;
  readonly messageDigests: Readonly<Record<string, string>> | null;
  readonly prState: PrState | null;
  readonly baseRef: string | null;
  readonly referencedThreads: ReadonlyArray<{ readonly channelId: string; readonly rootTs: string }> | null;
  readonly observedAt: string;
  readonly lastCheckedAt: string | null;
  readonly lastFailedAt: string | null;
  readonly deletedAt: string | null;
}

export interface KnownThread {
  readonly decisionId: string;
  readonly channelId: string;
  readonly rootTs: string;
  /** Rotation key: the later of last_checked_at and last_failed_at (OV5-11). */
  readonly lastAttemptAt: string | null;
}

export interface ReadyAssessment {
  readonly id: number;
  readonly promptVersion: string;
  readonly model: string;
  readonly hasExplanation: boolean;
}

export interface DecisionVersionRow {
  readonly id: number;
  readonly decisionId: string;
  readonly versionNo: number;
  readonly channelId: string;
  readonly rootTs: string;
  readonly summary: string;
  readonly evidenceTs: readonly string[];
}

export interface PairToJudge {
  readonly decisionVersionId: number;
  readonly decisionId: string;
  readonly prNumber: number;
  /** null: never judged on this version (judged first, K3). */
  readonly judgedAt: string | null;
}

export interface Queries {
  getSettings(): AppSettings;
  getAdminState(): AdminState;
  getTaskComponents(taskIds: readonly number[]): ReadonlyMap<number, readonly { id: string; name: string }[]>;
  getTaskContext(taskId: number): TaskContext;
  getCursor(personaId: string, taskId: number): CursorState | null;
  getCurrentObservation(subject: { kind: SubjectKind; id: string }): ObservationRow | null;
  getKnownDecisionThreads(): readonly KnownThread[];
  /** PRs with a stored assessment or link, re-read outside the window (UD-24, UD-26). */
  getTrackedPrs(componentIds: readonly string[]): readonly number[];
  getKnownRelevantPrs(taskId: number, cap: number): readonly number[];
  /** Only a `ready` assessment is reused (OV5-13). */
  getReadyAssessment(prNumber: number, componentId: string, factKey: string): ReadyAssessment | null;
  getCurrentDecisionVersions(): readonly DecisionVersionRow[];
  /** Known-PR rotation: never-judged pairs first, then the oldest judged_at (K3, OV5-6). */
  getPairsToJudge(prNumbers: readonly number[], cap: number): readonly PairToJudge[];
  getSpendToday(): { readonly settledUsd: number; readonly reservedUsd: number };

  // Item DTO projections for http; `now` drives lazy snoozes and TTL expiry (design §9 item 7).
  getCards(personaId: string, taskId: number, cardIds: readonly string[], now: string): readonly Card[];
  getCatchupView(personaId: string, taskId: number, now: string): CatchupView;
  listDecisions(personaId: string, now: string): readonly DecisionListItem[];
  getDecisionDetail(personaId: string, decisionId: string, now: string): DecisionDetail | null;
  listLinks(personaId: string, now: string): readonly LinkItem[];
  getReviewQueue(
    personaId: string,
    filter: { tab: QueueTab; type: QueueItemType | 'all' },
    now: string,
  ): { counts: Record<QueueTab, Record<'all' | QueueItemType, number>>; items: readonly ReviewQueueItem[] };
  listMappings(personaId: string, now: string): readonly MappingItem[];
}

export function createQueries(_store: Store, _clock: Clock): Queries {
  const stub = (name: string) => () => notImplemented(`queries.${name}`, 'WP4');
  return {
    getSettings: stub('getSettings'),
    getAdminState: stub('getAdminState'),
    getTaskComponents: stub('getTaskComponents'),
    getTaskContext: stub('getTaskContext'),
    getCursor: stub('getCursor'),
    getCurrentObservation: stub('getCurrentObservation'),
    getKnownDecisionThreads: stub('getKnownDecisionThreads'),
    getTrackedPrs: stub('getTrackedPrs'),
    getKnownRelevantPrs: stub('getKnownRelevantPrs'),
    getReadyAssessment: stub('getReadyAssessment'),
    getCurrentDecisionVersions: stub('getCurrentDecisionVersions'),
    getPairsToJudge: stub('getPairsToJudge'),
    getSpendToday: stub('getSpendToday'),
    getCards: stub('getCards'),
    getCatchupView: stub('getCatchupView'),
    listDecisions: stub('listDecisions'),
    getDecisionDetail: stub('getDecisionDetail'),
    listLinks: stub('listLinks'),
    getReviewQueue: stub('getReviewQueue'),
    listMappings: stub('listMappings'),
  };
}
