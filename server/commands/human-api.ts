// Human commands, called by http only (design §3). Each is one transaction: version check, epoch fence,
// eligibility re-check (zero source calls, INV-26), the mutation and its audit row (design §9). The
// persona always comes from the session (R2-11). WP4 implements; WP0 fixes the signatures.
import type { Clock } from '#shared/clock.ts';
import type { AppMode, EntityType, HumanStatus, RemindPreset, Variant } from '#shared/enums.ts';
import type { Store } from '../store/db.ts';
import { notImplemented, type CommandResult } from './result.ts';

export interface HumanContext {
  readonly personaId: string;
  /** The epoch the request echoes; a stale one gets RESET (C2, INV-17). */
  readonly epoch: number;
}

export interface Saved {
  readonly version: number;
}

export interface EndpointInput {
  readonly method: string;
  readonly pathTemplate: string;
  readonly responseIdentifiers: readonly string[];
}

export interface MappingInput {
  readonly name: string;
  readonly paths: readonly string[];
  readonly endpoints: readonly EndpointInput[];
  readonly taskIds: readonly number[];
}

export interface HumanCommands {
  /**
   * Binds the status to the version and thread observation shown; otherwise CHANGED (R2-1, OV-4).
   * Saving the same human status while "Changed since analysis" re-confirms (Confirmed, V3) or
   * reaffirms (Unresolved, Not a decision, Superseded; UD-28): a non-material version with the
   * fingerprints shown, which clears the flag. Reaffirming Superseded must echo the current
   * `supersededBy`; a different one is refused (VALIDATION).
   */
  setDecisionStatus(
    ctx: HumanContext,
    input: { decisionId: string; versionId: number; observationId: number; status: HumanStatus; supersededBy: string | null; expectedVersion: number },
  ): CommandResult<Saved>;
  /** Binds the decision version, thread observation and PR observation shown (OV4-1, OV5-7, OV6-3). */
  reviewLink(
    ctx: HumanContext,
    input: { linkId: number; action: 'confirm' | 'reject'; decisionVersionId: number; threadObservationId: number; prObservationId: number; expectedVersion: number },
  ): CommandResult<Saved>;
  /** Should: link a different PR by hand (SM-2). */
  createLink(ctx: HumanContext, input: { decisionId: string; prNumber: number }): CommandResult<Saved & { linkId: number }>;
  /** Impact review actions; the assessment shown must be current (OV6-4). */
  reviewItemAction(
    ctx: HumanContext,
    input: {
      itemId: number;
      action: 'confirm' | 'not_relevant' | 'remind_later' | 'dismiss' | 'reopen';
      assessmentId: number;
      remind: { preset: RemindPreset; timeZone: string | null } | null;
      expectedVersion: number;
    },
  ): CommandResult<Saved>;
  /** Undo-latest over human events only (D10, V-21); CONFLICT shows another person's later action. */
  undo(ctx: HumanContext, input: { entityType: EntityType; entityId: string; expectedVersion: number }): CommandResult<Saved & { undoneEventId: number }>;
  createMapping(ctx: HumanContext, input: MappingInput): CommandResult<Saved & { componentId: string }>;
  /** A material edit bumps mapping_version and clears verification in the same transaction (R2-16, V1-B). */
  updateMapping(ctx: HumanContext, input: MappingInput & { componentId: string; expectedVersion: number }): CommandResult<Saved>;
  verifyMapping(ctx: HumanContext, input: { componentId: string; action: 'verify' | 'unverify'; expectedVersion: number }): CommandResult<Saved>;
  removeMapping(ctx: HumanContext, input: { componentId: string; expectedVersion: number }): CommandResult<Saved>;
  recordStudyEvent(ctx: HumanContext & { sessionId: string }, input: { event: string; subjectIds: readonly string[] }): CommandResult<void>;
}

export interface AdminCommands {
  /** Increments reset_epoch, clears app tables and loads the baseline, in one transaction (design §9 item 5). */
  reset(input: { mode: AppMode; variant: Variant; studyPersonaId: string | null }): CommandResult<{ epoch: number }>;
}

export function createHumanCommands(_store: Store, _clock: Clock): HumanCommands {
  return {
    setDecisionStatus: () => notImplemented('setDecisionStatus', 'WP4'),
    reviewLink: () => notImplemented('reviewLink', 'WP4'),
    createLink: () => notImplemented('createLink', 'WP4'),
    reviewItemAction: () => notImplemented('reviewItemAction', 'WP4'),
    undo: () => notImplemented('undo', 'WP4'),
    createMapping: () => notImplemented('createMapping', 'WP4'),
    updateMapping: () => notImplemented('updateMapping', 'WP4'),
    verifyMapping: () => notImplemented('verifyMapping', 'WP4'),
    removeMapping: () => notImplemented('removeMapping', 'WP4'),
    recordStudyEvent: () => notImplemented('recordStudyEvent', 'WP4'),
  };
}

export function createAdminCommands(_store: Store, _clock: Clock): AdminCommands {
  return { reset: () => notImplemented('reset', 'WP4') };
}
