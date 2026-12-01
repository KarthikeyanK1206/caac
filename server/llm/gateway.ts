// STUB (tests first): the LLM gateway.
import type { LimitsConfig, RulesConfig } from '#shared/config.ts';
import type { LlmTask } from '#shared/enums.ts';
import type { LlmInput, LlmOutput } from '#shared/llm/schemas.ts';
import type { SpendCommands } from '../commands/spend-api.ts';
import type { BuiltInput } from './inputs/types.ts';
import type { PromptSet } from './prompts/index.ts';
import type { LlmProvider } from './providers/provider.ts';
import type { ValidationCode, ValidationIssue } from './validators/index.ts';

export interface PreparedRequest<T extends LlmTask> {
  readonly task: T;
  readonly promptVersion: string;
  readonly model: string;
  readonly system: string;
  /** Redacted and schema-checked: exactly what is keyed and sent. */
  readonly input: LlmInput<T>;
  readonly requestKey: string;
}

export type LlmFailureReason =
  | 'invalid_output'
  | 'timeout'
  | 'rate_limited'
  | 'transient'
  | 'missing_fixture'
  | 'refused'
  | 'input_too_large'
  | 'aborted'
  | 'spend_error';

export type LlmCallResult<T extends LlmTask> =
  | {
      readonly status: 'ok';
      readonly output: LlmOutput<T>;
      readonly notes: readonly ValidationIssue[];
      readonly requestKey: string;
      readonly promptVersion: string;
      readonly model: string;
      readonly cached: boolean;
      readonly attempts: number;
    }
  | {
      readonly status: 'failed';
      readonly reason: LlmFailureReason;
      readonly errorCodes: readonly ValidationCode[];
      readonly requestKey: string;
      readonly attempts: number;
    }
  | { readonly status: 'budget_paused'; readonly requestKey: string; readonly attempts: number };

export type LlmAttemptOutcome = 'ok' | 'invalid' | 'error' | 'budget_refused' | 'input_too_large' | 'aborted';

/** Log events carry IDs and counts only, never prompt or output content (design §11). */
export type LlmLogEvent =
  | { readonly event: 'llm.cache_hit'; readonly task: LlmTask; readonly requestKey: string; readonly runId: string | null }
  | {
      readonly event: 'llm.attempt';
      readonly task: LlmTask;
      readonly requestKey: string;
      readonly runId: string | null;
      readonly attempt: number;
      readonly outcome: LlmAttemptOutcome;
      readonly ledgerId: number | null;
      readonly inputTokens: number;
      readonly outputTokens: number;
      readonly latencyMs: number;
      readonly codes: readonly string[];
    };

export interface GatewayConfig {
  readonly provider: LlmProvider;
  readonly spend: SpendCommands;
  /** The model for the current mode (limits.llm.model.fixture in Increment 1). */
  readonly model: string;
  readonly limits: LimitsConfig;
  readonly rules: RulesConfig;
  readonly log?: (event: LlmLogEvent) => void;
  /** Validated outputs kept in memory, by requestKey (default 500). */
  readonly cacheEntries?: number;
}

export interface CallOptions {
  readonly runId: string | null;
  readonly signal?: AbortSignal;
}

export interface LlmGateway {
  readonly prompts: PromptSet;
  prepare<T extends LlmTask>(built: BuiltInput<T>): PreparedRequest<T>;
  call<T extends LlmTask>(built: BuiltInput<T>, options: CallOptions): Promise<LlmCallResult<T>>;
  clearCache(): void;
}

export function createLlmGateway(_config: GatewayConfig): LlmGateway {
  return {
    prompts: undefined as never,
    prepare: (built) => ({ task: built.task, promptVersion: '', model: '', system: '', input: built.input, requestKey: '' }),
    call: () => Promise.resolve({ status: 'failed', reason: 'transient', errorCodes: [], requestKey: '', attempts: 0 }),
    clearCache: () => {},
  };
}
