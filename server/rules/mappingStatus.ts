// Mapping verification derived at read time (design §4 `component`, §6; R2-16, V1-B, K-2, V-25). Pure.
import type { MappingSmState, MappingStatus } from '#shared/enums.ts';
import { notImplemented } from './stub.ts';

export interface MappingRow {
  readonly mappingStatus: MappingStatus;
  readonly mappingVersion: number;
  readonly verifiedVersion: number | null;
  readonly outdatedReason: string | null;
  readonly removedAt: string | null;
}

export function mappingState(_mapping: MappingRow): MappingSmState {
  return notImplemented('mappingState', 'WP2');
}

/** Verified only while verified_version = mapping_version and the mapping isn't outdated or removed. */
export function isMappingVerified(_mapping: MappingRow): boolean {
  return notImplemented('isMappingVerified', 'WP2');
}
