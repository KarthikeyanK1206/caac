// The fixture GitHub adapter (plan §8 step 1): issues assigned to a login with PRs filtered out (PC §9,
// E-8 note); PRs updated since a time, newest first; the PR object; PR files with patch, additions and
// deletions (a fixture may omit or truncate the patch, K-4); file contents at a ref; the tree with blob
// SHAs. Timestamps are rebased on the reset time. Every call goes through the fixture gate.
import type { GitHubPort } from '../ports.ts';
import type { FixtureGate } from './gate.ts';
import type { FixtureWorld } from './world.ts';
import { notImplemented } from '../stub.ts';

export function createFixtureGitHubPort(_world: FixtureWorld, _gate: FixtureGate): GitHubPort {
  return notImplemented('createFixtureGitHubPort');
}
