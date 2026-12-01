// The thread prefilter for extract_decisions in a catch-up (design §5 C6, V2-B). Pure.
import type { OperationRef } from './contractDiff.ts';
import { notImplemented } from './stub.ts';

export interface PrefilterThread {
  readonly channelId: string;
  readonly rootTs: string;
  /** DEC-n when the thread already has a decision. */
  readonly decisionId: string | null;
  readonly messages: ReadonlyArray<{ readonly ts: string; readonly text: string }>;
}

export interface PrefilterPr {
  readonly number: number;
  readonly title: string;
  readonly body: string;
  readonly referencedThreads: ReadonlyArray<{ readonly channelId: string; readonly rootTs: string }>;
  readonly changedIdentifiers: readonly string[];
}

export interface PrefilterContext {
  /** The run's candidate PRs plus the task's already-known relevant PRs (capped in limits.json, K-15). */
  readonly prs: readonly PrefilterPr[];
  readonly endpoints: readonly OperationRef[];
  readonly componentNames: readonly string[];
}

export type PrefilterReason = 'pr_references_thread' | 'pr_mentions_decision' | 'thread_mentions_pr' | 'endpoint_path' | 'changed_identifier' | 'component_name';

export function prefilterThread(_thread: PrefilterThread, _context: PrefilterContext): { passes: boolean; reasons: PrefilterReason[] } {
  return notImplemented('prefilterThread', 'WP2');
}
