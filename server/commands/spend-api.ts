// The only commands llm/ may call (design §3: reserveSpend, settleSpend; R2-12, INV-31).
import type { Clock } from '#shared/clock.ts';
import type { LlmTask } from '#shared/enums.ts';
import type { Store } from '../store/db.ts';
import { notImplemented, type CommandResult } from './result.ts';

export interface ReserveSpendInput {
  readonly runId: string | null;
  readonly purpose: LlmTask;
  readonly model: string;
  readonly maxInputTokens: number;
  readonly maxOutputTokens: number;
  /** Worst case: max tokens × price; a retry is a separate attempt (design §9 item 8). */
  readonly reservedMaxCost: number;
}

/** Refused (zero provider calls) when settled + outstanding + this reservation would exceed the cap. */
export type ReserveSpendResult = { readonly reserved: true; readonly ledgerId: number } | { readonly reserved: false; readonly reason: 'daily_cap' };

export interface SettleSpendInput {
  readonly ledgerId: number;
  readonly inputTokens: number;
  readonly outputTokens: number;
  readonly actualCost: number;
  readonly latencyMs: number;
  readonly outcome: 'ok' | 'invalid' | 'error';
}

export interface SpendCommands {
  reserveSpend(input: ReserveSpendInput): CommandResult<ReserveSpendResult>;
  settleSpend(input: SettleSpendInput): CommandResult<void>;
}

export function createSpendCommands(_store: Store, _clock: Clock): SpendCommands {
  return {
    reserveSpend: () => notImplemented('reserveSpend', 'WP4'),
    settleSpend: () => notImplemented('settleSpend', 'WP4'),
  };
}
