// Impact facts at analysis time and classification at read time (design §6 OVC4, UD-27, DR4-6;
// PC §4.5; INV-09, FR-IE-02/03/06). Pure.
import type { Certainty, ChangeKind, Classification, ImpactUncertainReason, PrStateLabel } from '#shared/enums.ts';
import type { Citation } from '#shared/dto/cards.ts';
import type { LabelRef } from '#shared/vocabulary.ts';
import type { UncertainReadFact } from './citations.ts';
import type { FieldChange, OperationDiff } from './contractDiff.ts';
import { notImplemented } from './stub.ts';

export interface ImpactAssessmentInput {
  readonly operations: readonly OperationDiff[];
  readonly citations: readonly Citation[];
  readonly uncertainReads: readonly UncertainReadFact[];
}

export interface ImpactAssessment {
  readonly changedElements: FieldChange[];
  readonly uncertainReasons: ImpactUncertainReason[];
}

export function assessImpact(_input: ImpactAssessmentInput): ImpactAssessment {
  return notImplemented('assessImpact', 'WP2');
}

/** What an assessment stores (design §4 `assessment`): enough to classify at read time. */
export interface StoredImpactFacts {
  readonly changedElements: ReadonlyArray<{ readonly kind: ChangeKind }>;
  readonly citationCount: number;
  readonly uncertainReasons: readonly ImpactUncertainReason[];
}

export interface Classified {
  readonly classification: Classification;
  /** null: no certainty label (Non-breaking, PC §4.5). */
  readonly certainty: Certainty | null;
}

export function classify(_facts: StoredImpactFacts, _prLabel: PrStateLabel): Classified {
  return notImplemented('classify', 'WP2');
}

export function classificationChip(_classified: Classified, _prLabel: PrStateLabel): { label: LabelRef; tone: 'normal' | 'neutral' } {
  return notImplemented('classificationChip', 'WP2');
}
