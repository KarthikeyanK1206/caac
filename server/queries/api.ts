// Read-only projections (design §3 `queries/`, R2-4, R2-9). Persona- and epoch-scoped (R2-11); queries
// may use rules/ (SM tables, availability; X-4) and never sources, llm or commands. http reads item DTOs
// here; the pipeline reads its run inputs here. WP4 implements; WP0 fixes the signatures.
import type { Clock } from '#shared/clock.ts';
import type { AppMode, EntityType, HttpMethod, PrState, QueueItemType, QueueTab, SubjectKind, Variant } from '#shared/enums.ts';
import { ENTITY_TYPES } from '#shared/enums.ts';
import type { HistoryEvent } from '#shared/dto/history.ts';
import type { AdminState } from '#shared/dto/admin.ts';
import type { Card } from '#shared/dto/cards.ts';
import type { DecisionDetail, DecisionListItem } from '#shared/dto/decisions.ts';
import type { LinkItem } from '#shared/dto/links.ts';
import type { MappingItem } from '#shared/dto/mappings.ts';
import type { ReviewQueueItem } from '#shared/dto/queue.ts';
import type { CatchupView } from '#shared/dto/runs.ts';
import type { RunNotice } from '#shared/dto/runs.ts';
import { label } from '#shared/vocabulary.ts';
import type { Store } from '../store/db.ts';
import { deriveDecision, deriveLink, deriveMapping, mappingSmState, type DeriveContext } from '../store/itemState.ts';
import { createReadRepo, subjectIds, SYSTEM } from '../store/repos/read.ts';
import { parseCardId } from './cards.ts';
import { cardFor, decisionDetail, decisionListItem, limitedCard, linkItem, mappingItem, person, reviewQueue, type View } from './present.ts';
import { RULES } from './rules.ts';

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
  readonly endpoints: ReadonlyArray<{ readonly method: HttpMethod; readonly pathTemplate: string; readonly responseIdentifiers: readonly string[] }>;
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
  /**
   * CCR-4, GET /api/history: an entity's events (a personal review item only for its owner), or with
   * `entity` null the persona's own actions (Review history). Undo targets human events only (D10).
   */
  getHistory(personaId: string, entity: { entityType: EntityType; entityId: string } | null): readonly HistoryEvent[];
}

export function createQueries(store: Store, clock: Clock): Queries {
  // queries/ gets only the read repository (R2-4); nothing here writes.
  const read = createReadRepo(store.db);
  const env = store.env;
  const ttlMinutes = env.limits.evidence.ttlMinutes;
  const derive = (now: string): DeriveContext => ({ read, rules: RULES, now, ttlMinutes });
  const view = (personaId: string, now: string): View => ({ read, env, derive: derive(now), epoch: read.getSettings().epoch, viewer: personaId });

  function taskComponents(taskId: number): TaskComponent[] {
    return read.getTaskComponentIds(taskId).map((id) => {
      const c = read.getComponent(id)!;
      const sm = mappingSmState(c);
      return {
        id: c.id,
        name: c.name,
        mappingVersion: c.mappingVersion,
        paths: read.getPaths(c.id),
        endpoints: read.getEndpoints(c.id).map((e) => ({ method: e.method, pathTemplate: e.pathTemplate, responseIdentifiers: [...e.responseIdentifiers] })),
        verified: sm === 'verified',
        outdated: sm === 'outdated',
      };
    });
  }

  return {
    getSettings: () => read.getSettings(),

    getAdminState() {
      const s = read.getSettings();
      const day = clock.now().slice(0, 10);
      const spent = read.spendForDay(day);
      return {
        mode: s.mode,
        variant: s.variant,
        epoch: s.epoch,
        studyPersonaId: s.studyPersonaId,
        // Increment 1 offers fixture mode only (A-9).
        availableModes: ['fixture'],
        spend: { day, settledUsd: spent.settledUsd, reservedUsd: spent.reservedUsd, capUsd: env.limits.spend.dailyCapUsd },
        warnings: [],
      };
    },

    getTaskComponents: (taskIds) => new Map(taskIds.map((t) => [t, read.getTaskComponentIds(t).map((id) => ({ id, name: read.getComponent(id)!.name }))])),

    getTaskContext: (taskId) => ({ taskId, components: taskComponents(taskId), componentSetDigest: read.componentSetDigest(taskId) }),

    getCursor(personaId, taskId) {
      const s = read.getCatchupState(personaId, taskId);
      return s ? { windowStart: s.windowStart, lastCatchupAt: s.lastCatchupAt, lastRunId: s.lastRunId } : null;
    },

    getCurrentObservation: (subject) => read.getCurrentObservation(subject.kind, subject.id),

    getKnownDecisionThreads() {
      const later = (a: string | null, b: string | null) => (a === null ? b : b === null ? a : a > b ? a : b);
      return read
        .listDecisions()
        .map((d) => {
          const o = read.getCurrentObservation('slack_thread', subjectIds.thread(d.channelId, d.rootTs));
          return { decisionId: d.id, channelId: d.channelId, rootTs: d.rootTs, lastAttemptAt: o ? later(o.lastCheckedAt, o.lastFailedAt) : null };
        })
        .sort((a, b) => (a.lastAttemptAt ?? '') .localeCompare(b.lastAttemptAt ?? ''));
    },

    getTrackedPrs(componentIds) {
      const ids = new Set(componentIds);
      const prs = new Set<number>([
        ...read.listAssessments().filter((a) => ids.has(a.componentId)).map((a) => a.prNumber),
        ...read.listLinks().map((l) => l.prNumber),
      ]);
      return [...prs].sort((a, b) => a - b);
    },

    getKnownRelevantPrs(taskId, cap) {
      const ids = new Set(read.getTaskComponentIds(taskId));
      const prs: number[] = [];
      const relevant = read
        .listAssessments()
        .filter((a) => ids.has(a.componentId) && a.status === 'ready' && a.relevance.label !== 'excluded')
        .sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : a.updatedAt > b.updatedAt ? -1 : b.id - a.id));
      for (const a of relevant) if (!prs.includes(a.prNumber)) prs.push(a.prNumber);
      return prs.slice(0, cap);
    },

    getReadyAssessment(prNumber, componentId, factKey) {
      const a = read.getAssessmentByKey(prNumber, componentId, factKey);
      return a && a.status === 'ready' ? { id: a.id, promptVersion: a.promptVersion ?? '', model: a.model ?? '', hasExplanation: a.explanation !== null } : null;
    },

    getCurrentDecisionVersions() {
      return read.listDecisions().map((d) => {
        const v = read.getVersion(d.currentVersionId!)!;
        return { id: v.id, decisionId: d.id, versionNo: v.versionNo, channelId: d.channelId, rootTs: d.rootTs, summary: v.summary, evidenceTs: v.evidence.map((e) => e.ts) };
      });
    },

    getPairsToJudge(prNumbers, cap) {
      const pairs: Array<PairToJudge & { seq: number }> = [];
      for (const d of read.listDecisions()) {
        const current = d.currentVersionId!;
        for (const prNumber of prNumbers) {
          const l = read.getLinkByPair(d.id, prNumber);
          // "Judged on X": decision_version_id = X while undecided, ai_decision_version_id = X once decided.
          const judgedOnCurrent = l !== null && (l.state === 'suggested' || l.state === 'not_suggested' ? l.decisionVersionId === current : l.aiDecisionVersionId === current);
          if (!judgedOnCurrent) pairs.push({ decisionVersionId: current, decisionId: d.id, prNumber, judgedAt: l?.judgedAt ?? null, seq: d.seq });
        }
      }
      // Never-judged pairs first, then the oldest judged_at (K3, OV5-6).
      return pairs
        .sort((a, b) => (a.judgedAt === null ? 0 : 1) - (b.judgedAt === null ? 0 : 1) || (a.judgedAt ?? '').localeCompare(b.judgedAt ?? '') || a.seq - b.seq || a.prNumber - b.prNumber)
        .slice(0, cap)
        .map(({ seq: _seq, ...p }) => p);
    },

    getSpendToday: () => read.spendForDay(clock.now().slice(0, 10)),

    getCards(personaId, taskId, cardIds, now) {
      const v = view(personaId, now);
      const cards: Card[] = [];
      for (const id of cardIds) {
        const parsed = parseCardId(id);
        if (parsed?.kind === 'limited' && parsed.taskId === taskId) cards.push(limitedCard(v, taskId));
        if (parsed?.kind === 'impact') {
          const card = cardFor(v, taskId, parsed.prNumber, parsed.componentId);
          if (card) cards.push(card);
        }
      }
      return cards;
    },

    getCatchupView(personaId, taskId, now) {
      const v = view(personaId, now);
      const state = read.getCatchupState(personaId, taskId);
      const saved = state?.lastView ?? null;
      if (!state || !saved) return { taskId, runId: null, status: null, cards: [], notices: [], window: null, coverage: null, updatedAt: null, epoch: v.epoch };
      const cards: Card[] = [];
      saved.cardIds.forEach((id, i) => {
        const parsed = parseCardId(id);
        if (parsed?.kind === 'limited') cards.push(limitedCard(v, taskId));
        if (parsed?.kind === 'impact') {
          const card = cardFor(v, taskId, parsed.prNumber, parsed.componentId, saved.pinnedAssessmentIds[i]);
          if (card) cards.push(card);
        }
      });
      // The reasons finishRun saved with the view (CCR-2), each once, above the "nothing is skipped" line.
      const notices: RunNotice[] =
        saved.status === 'partial'
          ? [{ kind: 'partial', reasons: [...saved.partialReasons], nextCatchupFrom: state.windowStart, lines: state.windowStart ? [label('partial.nothing_skipped', { date: state.windowStart.slice(0, 10) })] : [] }]
          : [];
      const k = saved.coverage.knownThreads;
      const labels = [
        ...(saved.coverage.slackThreadsSince ? [label('catchup.slack_coverage', { date: saved.coverage.slackThreadsSince.slice(0, 10) })] : []),
        ...(k && k.refreshed < k.total ? [label('catchup.known_threads', { refreshed: k.refreshed, total: k.total })] : []),
      ];
      return {
        taskId,
        runId: saved.runId,
        status: saved.status,
        cards,
        notices,
        window: saved.window,
        coverage: { slackThreadsSince: saved.coverage.slackThreadsSince, knownThreads: saved.coverage.knownThreads, labels },
        updatedAt: saved.updatedAt,
        epoch: v.epoch,
      };
    },

    listDecisions(personaId, now) {
      const v = view(personaId, now);
      return read.listDecisions().map((d) => decisionListItem(v, deriveDecision(v.derive, d)));
    },

    getDecisionDetail(personaId, decisionId, now) {
      const v = view(personaId, now);
      const d = read.getDecision(decisionId);
      return d ? decisionDetail(v, deriveDecision(v.derive, d)) : null;
    },

    listLinks(personaId, now) {
      const v = view(personaId, now);
      return read
        .listLinks()
        .map((l) => deriveLink(v.derive, l))
        .filter((l) => l !== null)
        .map((l) => linkItem(v, l));
    },

    getReviewQueue: (personaId, filter, now) => reviewQueue(view(personaId, now), filter),

    getHistory(personaId, entity) {
      const v = view(personaId, clock.now());
      const known = new Set<string>(ENTITY_TYPES);
      // A review item is personal (FR-RV-10): only its owner reads its events.
      if (entity?.entityType === 'review_item' && read.getReviewItem(Number(entity.entityId))?.personaId !== personaId) return [];
      const rows = entity
        ? read.listAudit({ entityType: entity.entityType, entityId: entity.entityId })
        : read.listAudit({ actor: personaId }).filter((e) => known.has(e.entityType));
      return rows.map((e) => ({
        id: e.id,
        at: e.at,
        actor: e.actor === SYSTEM ? null : person(v, e.actor),
        entityType: e.entityType as EntityType,
        entityId: e.entityId,
        action: e.action,
        undoesEventId: e.undoesEventId,
      }));
    },

    listMappings(personaId, now) {
      const v = view(personaId, now);
      return read.listComponents().map((c) => mappingItem(v, deriveMapping(v.derive, c)));
    },
  };
}
