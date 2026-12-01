// STUB (tests first)
import type { LabelRef } from '#shared/vocabulary.ts';
export interface FilterChipOption<T extends string> {
  value: T;
  label: LabelRef;
  count: number;
}
export function FilterChips<T extends string>(_props: { options: readonly FilterChipOption<T>[]; value: T; onChange: (value: T) => void }) {
  return null;
}
