// STUB (tests first).
import type { RulesConfig } from '#shared/config.ts';
import type { LlmTask } from '#shared/enums.ts';
import type { LlmInput, LlmOutput } from '#shared/llm/schemas.ts';

export type LlmOutputLimits = RulesConfig['llmOutput'];

export type ValidationCode =
  | 'schema'
  | 'unknown_id'
  | 'summary_too_long'
  | 'explanation_too_long'
  | 'too_many_sentences'
  | 'no_citation'
  | 'unknown_identifier'
  | 'states_pr_state'
  | 'states_classification'
  | 'rationale_too_long'
  | 'duplicate_judgment'
  | 'downgraded_likely_agreed'
  | 'dropped_identifier'
  | 'dropped_change'
  | 'deduplicated_next_actions';

export interface ValidationIssue {
  readonly code: ValidationCode;
  /** Safe for the retry prompt (IDs and identifier-like tokens only); never logged. */
  readonly detail: string;
}

export type ValidationResult<T extends LlmTask> =
  | { readonly ok: true; readonly output: LlmOutput<T>; readonly notes: readonly ValidationIssue[] }
  | { readonly ok: false; readonly errors: readonly ValidationIssue[] };

export function validateOutput<T extends LlmTask>(_task: T, _input: LlmInput<T>, output: unknown, _limits: LlmOutputLimits): ValidationResult<T> {
  return { ok: true, output: output as LlmOutput<T>, notes: [] };
}
