// STUB (tests first).
import type { RulesConfig } from '#shared/config.ts';
import type { LlmTask } from '#shared/enums.ts';

export interface TaskPrompt {
  readonly version: string;
  readonly system: string;
}

export type PromptSet = { readonly [T in LlmTask]: TaskPrompt };

export const PROMPT_VERSIONS: { readonly [T in LlmTask]: string } = {
  extract_decisions: '',
  explain_impact: '',
  judge_link: '',
  extract_changes: '',
};

export function createPrompts(_limits: RulesConfig['llmOutput']): PromptSet {
  const p = { version: '', system: '' };
  return { extract_decisions: p, explain_impact: p, judge_link: p, extract_changes: p };
}

export function retrySystemPrompt(system: string, _errors: ReadonlyArray<{ readonly code: string; readonly detail: string }>): string {
  return system;
}
