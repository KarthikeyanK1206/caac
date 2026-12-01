// Read-time PR-state labels (design §6, UD-27, X8, FR-IE-12) and the DR4-6 neutral tone. Pure.
import type { PrState, PrStateLabel } from '#shared/enums.ts';
import type { LabelRef } from '#shared/vocabulary.ts';
import { notImplemented } from './stub.ts';

export interface PrStateInput {
  readonly prState: PrState;
  /** The branch the PR targets or was merged into (the current PR observation's base_ref). */
  readonly baseRef: string;
  readonly defaultBranch: string;
}

export function prStateLabel(_input: PrStateInput): PrStateLabel {
  return notImplemented('prStateLabel', 'WP2');
}

export function prStateLabelRef(_input: PrStateInput): LabelRef {
  return notImplemented('prStateLabelRef', 'WP2');
}

/** DR4-6: beside a closed or non-main PR the classification chip renders neutral. */
export function classificationTone(_label: PrStateLabel): 'normal' | 'neutral' {
  return notImplemented('classificationTone', 'WP2');
}
