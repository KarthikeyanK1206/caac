// STUB (tests first).
import type { HttpMethod } from '#shared/enums.ts';
import type { BuiltInput } from './types.ts';

export interface ExtractChangesSource {
  readonly endpoint: { readonly method: HttpMethod; readonly path: string };
  readonly hunks: ReadonlyArray<{ readonly ref: string; readonly path: string; readonly lines: readonly string[] }>;
}

export function buildExtractChangesInput(source: ExtractChangesSource): BuiltInput<'extract_changes'> {
  return { task: 'extract_changes', input: { endpoint: source.endpoint, hunks: [] }, aliases: new Map(), pseudonyms: new Map() };
}
