// The link headline (PC §4.5 + design §6 K-5; FR-DL-08). Pure.
import type { HumanStatus, LinkConfidence } from '#shared/enums.ts';
import type { LabelRef } from '#shared/vocabulary.ts';
import { notImplemented } from './stub.ts';

export interface HeadlineInput {
  readonly humanStatus: HumanStatus | null;
  /** The decision's current version is materially newer than the one its human status binds to. */
  readonly currentIsMateriallyNewer: boolean;
  /** The shared score; null for a user-created link. */
  readonly confidence: LinkConfidence | null;
}

export function linkHeadline(_input: HeadlineInput): LabelRef[] {
  return notImplemented('linkHeadline', 'WP2');
}
