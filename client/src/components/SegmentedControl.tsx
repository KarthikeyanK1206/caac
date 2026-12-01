// STUB (tests first)
import type { LabelRef } from '#shared/vocabulary.ts';
export interface SegmentedControlProps<T extends string> {
  options: readonly { value: T; label: LabelRef }[];
  value: T | null;
  onChange: (value: T) => void;
  labelledBy: string;
  disabledReasonId?: string | null;
}
export function SegmentedControl<T extends string>(_props: SegmentedControlProps<T>) {
  return null;
}
