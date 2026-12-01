// The fixture Slack adapter (plan §8 step 2): channel history with oldest/latest bounds (oldest ≤ ts <
// latest), newest first, cursors and a configurable page size; whole threads (root, then replies oldest
// first), with reactions and edits; deletions shaped as E-1 is expected to record them (provisional);
// channel errors. Every call goes through the fixture gate (faults, barriers, counters, latency).
import type { SlackPort } from '../ports.ts';
import type { FixtureGate } from './gate.ts';
import type { FixtureWorld } from './world.ts';
import { notImplemented } from '../stub.ts';

export interface FixtureSlackOptions {
  /** limits.slack.historyPageSize. */
  readonly historyPageSize: number;
  /** Replies page size; defaults to the history page size. */
  readonly threadPageSize?: number;
}

export function createFixtureSlackPort(_world: FixtureWorld, _gate: FixtureGate, _options: FixtureSlackOptions): SlackPort {
  return notImplemented('createFixtureSlackPort');
}
