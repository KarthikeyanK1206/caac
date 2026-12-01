// Assembles the fixture sources for the composition root (fixture mode) and the golden harness:
// world + gate + adapters, wrapped in the whitelist guards. createFixtureTestbed adds a fake clock and
// exposes the fixture-control interface (plan §6 step 6).
import type { SourceBlock } from '#shared/config.ts';
import type { ClockPort, GitHubPort, SlackPort } from '../ports.ts';
import type { FakeClock, FixtureControl, TimelineControl } from './control.ts';
import type { FixtureGate, FixtureLatency } from './gate.ts';
import type { FixtureScenario } from './scenario.ts';
import { notImplemented } from '../stub.ts';

export interface FixtureSourcesOptions {
  readonly scenario: FixtureScenario;
  /** The fixture block of config/sources.json: the whitelist. */
  readonly sources: SourceBlock;
  readonly clock: ClockPort;
  readonly resetAt: string;
  /** limits.slack.historyPageSize. */
  readonly historyPageSize: number;
  readonly threadPageSize?: number;
  /** limits.fixture.latencyMs (A-6); 0 in tests. */
  readonly latencyMs?: FixtureLatency;
}

export interface FixtureSources {
  /** Guarded: a non-whitelisted channel is refused with zero calls. */
  readonly slack: SlackPort;
  /** Guarded: created only for the whitelisted repo. */
  readonly github: GitHubPort;
  readonly gate: FixtureGate;
  readonly timeline: TimelineControl;
  readonly resetAt: string;
  /** Rebuilds the fixture world on a new reset time (study reset); faults, barriers and counters stay. */
  reset(resetAt: string): void;
}

export function createFixtureSources(_options: FixtureSourcesOptions): FixtureSources {
  return notImplemented('createFixtureSources');
}

export interface FixtureTestbed extends FixtureSources {
  readonly clock: FakeClock;
  readonly control: FixtureControl;
}

/** Fixture sources on a fake clock that starts at `startAt`, which is also the first reset time. */
export function createFixtureTestbed(_options: Omit<FixtureSourcesOptions, 'clock' | 'resetAt'> & { readonly startAt: string }): FixtureTestbed {
  return notImplemented('createFixtureTestbed');
}
