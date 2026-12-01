// Relevance of a PR to a task's component (PC §4.5 as amended by design §6; FR-CU-02/03/05, FR-DM-08). Pure.
import type { RelevanceLabel, RelevanceSignal } from '#shared/enums.ts';
import type { LabelRef } from '#shared/vocabulary.ts';
import type { OperationRef } from './contractDiff.ts';
import { notImplemented } from './stub.ts';

export interface RelevanceInput {
  readonly pr: { readonly title: string; readonly body: string; readonly files: ReadonlyArray<{ readonly path: string; readonly patch: string | null }> };
  readonly component: {
    readonly name: string;
    readonly paths: readonly string[];
    readonly endpoints: readonly OperationRef[];
    /** The component's files at default-branch head (for field_overlap). */
    readonly sources: ReadonlyArray<{ readonly path: string; readonly content: string }>;
  };
  /** The PR's contract diff status, and whether any of the component's mapped operations changed. */
  readonly contract: { readonly status: 'untouched' | 'uncertain' | 'diffed'; readonly mappedOperationChanged: boolean };
  /** Identifiers the PR changed (contract field names, or extract_changes output). */
  readonly changedIdentifiers: readonly string[];
  /** verified_version = mapping_version and not outdated (mappingStatus.isMappingVerified). */
  readonly mappingVerified: boolean;
  /** The changes came only from the extract_changes LLM fallback. */
  readonly llmFallbackOnly: boolean;
}

export type RelevanceUncertainty = 'mapping_not_verified' | 'contract_uncertain' | 'llm_fallback_only';

export interface RelevanceResult {
  readonly label: RelevanceLabel;
  readonly signals: RelevanceSignal[];
  readonly uncertainty: RelevanceUncertainty[];
}

export function relevance(_input: RelevanceInput): RelevanceResult {
  return notImplemented('relevance', 'WP2');
}

export function relevanceLabelRef(_label: RelevanceLabel): LabelRef {
  return notImplemented('relevanceLabelRef', 'WP2');
}
