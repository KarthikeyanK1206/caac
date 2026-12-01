// STUB (tests first).
import type { BuiltInput } from './types.ts';

export interface ThreadMessageSource {
  readonly ts: string;
  readonly user: string;
  readonly text: string;
  readonly reactions: ReadonlyArray<{ readonly name: string; readonly users: readonly string[] }>;
}

export interface ThreadSource {
  /** messages[0] is the root; replies follow in thread order. */
  readonly messages: readonly ThreadMessageSource[];
}

export function buildExtractDecisionsInput(_thread: ThreadSource): BuiltInput<'extract_decisions'> {
  return { task: 'extract_decisions', input: { thread: { thread_id: 't1', messages: [] } }, aliases: new Map(), pseudonyms: new Map() };
}
