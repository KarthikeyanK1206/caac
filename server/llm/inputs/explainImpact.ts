// STUB (tests first).
import type { ChangeKind, HttpMethod } from '#shared/enums.ts';
import type { BuiltInput } from './types.ts';

export interface ChangedElementSource {
  readonly ref: string;
  readonly kind: ChangeKind;
  readonly old: string | null;
  readonly new: string | null;
}

export interface ImpactFacts {
  readonly endpoint: { readonly method: HttpMethod; readonly path: string };
  readonly component: { readonly name: string };
  readonly pr: { readonly number: number; readonly title: string };
  readonly changedElements: readonly ChangedElementSource[];
  readonly citations: ReadonlyArray<{ readonly ref: string; readonly path: string; readonly startLine: number; readonly endLine: number; readonly content: string }>;
  readonly uncertainReads: ReadonlyArray<{ readonly ref: string; readonly path: string; readonly line: number; readonly content: string }>;
}

export function buildExplainImpactInput(facts: ImpactFacts, _options: { readonly excerptContextLines: number }): BuiltInput<'explain_impact'> {
  return {
    task: 'explain_impact',
    input: { ...(facts as never), changed_elements: [], citations: [], uncertain_reads: [] },
    aliases: new Map(),
    pseudonyms: new Map(),
  };
}
