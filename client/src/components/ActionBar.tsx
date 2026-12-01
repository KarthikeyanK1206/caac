// STUB (tests first)
import type { ActionState } from '#shared/dto/common.ts';
import type { EvidenceState, ItemAction } from '#shared/enums.ts';
import type { VocabularyKey } from '#shared/vocabulary.ts';
export type Recheck = 'idle' | 'checking' | 'ok' | 'failed';
export interface ActionBarProps {
  actions: readonly ActionState[];
  evidenceState?: EvidenceState;
  recheck?: Recheck;
  onAction: (action: ItemAction, option?: string) => void;
  busyAction?: ItemAction | null;
  labels?: Partial<Record<ItemAction, VocabularyKey>>;
  exclude?: readonly ItemAction[];
}
export function ActionBar(_props: ActionBarProps) {
  return null;
}
