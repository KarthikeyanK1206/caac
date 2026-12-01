// The volume-marker boot check (PC §4.11, HA-14; plan §7.1): in production the app refuses to start
// unless the persistent volume is mounted, shown by a marker file the operator creates once.
import { existsSync } from 'node:fs';
import { join } from 'node:path';

export const VOLUME_MARKER = '.volume-marker';

export function volumeMarkerPresent(dataDir: string): boolean {
  return existsSync(join(dataDir, VOLUME_MARKER));
}

export function assertVolumeMarker(dataDir: string): void {
  if (!volumeMarkerPresent(dataDir)) {
    throw new Error(`The data volume is not mounted: ${join(dataDir, VOLUME_MARKER)} is missing. Refusing to start (PC §4.11).`);
  }
}
