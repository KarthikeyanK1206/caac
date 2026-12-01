// STUB (tests first).
import type { ChangedElementSource } from './explainImpact.ts';
import type { BuiltInput } from './types.ts';

export interface JudgeLinkSource {
  readonly pr: { readonly number: number; readonly title: string; readonly changedElements: readonly ChangedElementSource[] };
  readonly decisions: ReadonlyArray<{
    readonly decisionId: string;
    readonly summary: string;
    readonly messages: ReadonlyArray<{ readonly ts: string; readonly text: string }>;
  }>;
}

export function buildJudgeLinkInput(_source: JudgeLinkSource, _options: { readonly maxDecisions: number }): BuiltInput<'judge_link'> {
  return { task: 'judge_link', input: { pr: { id: 'x', number: 1, title: '', changed_elements: [] }, decisions: [] as never }, aliases: new Map(), pseudonyms: new Map() };
}
