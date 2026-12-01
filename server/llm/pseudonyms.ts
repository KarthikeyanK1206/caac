// STUB (tests first): per-thread pseudonyms.
export interface PseudonymSubject {
  readonly user: string;
  readonly text: string;
  readonly reactions: ReadonlyArray<{ readonly users: readonly string[] }>;
}

export interface ThreadPseudonyms {
  pseudonymOf(userId: string): string;
  /** Pseudonym → Slack user ID. */
  readonly mapping: ReadonlyMap<string, string>;
}

export function assignThreadPseudonyms(_messages: readonly PseudonymSubject[]): ThreadPseudonyms {
  return { pseudonymOf: () => 'M1', mapping: new Map() };
}

export function replaceMentions(text: string, _pseudonymOf: (userId: string) => string): string {
  return text;
}
