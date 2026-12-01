// Loads a fixture scenario directory (WP7 writes fixtures/scenario/; tests use synthetic ones):
//   slack/channels.json · slack/<key>.json (one thread each)
//   github/repo.json · github/issues.json · github/prs/<letter>.json
//   github/files/main/<path> · github/files/pr-<n>/<path>
// Reads only inside `dir`, and only at boot or reset: nothing is ever written (R2-13, INV-33).
import type { FixtureScenario } from './scenario.ts';
import { notImplemented } from '../stub.ts';

export function loadFixtureScenario(_dir: string): FixtureScenario {
  return notImplemented('loadFixtureScenario');
}
