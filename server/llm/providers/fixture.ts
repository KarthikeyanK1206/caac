// STUB (tests first): the fixture provider.
import type { LlmTask, Variant } from '#shared/enums.ts';
import type { LlmFixture } from '#shared/fixtures/llm.ts';
import { LlmProviderError, type LlmProvider } from './provider.ts';

export interface FixtureFile {
  /** Relative to fixtures/: `llm/<task>/<requestKey>.json` or `variants/<5a|5b>.json`. */
  readonly path: string;
  readonly content: unknown;
}

export interface LlmFixtureSet {
  readonly base: ReadonlyMap<string, LlmFixture>;
  readonly variants: ReadonlyMap<'5a' | '5b', ReadonlyMap<string, LlmFixture>>;
}

export function indexLlmFixtures(_files: readonly FixtureFile[]): LlmFixtureSet {
  return { base: new Map(), variants: new Map() };
}

/** A fault the fixture-control layer injects into an LLM call (FixtureControl's `llm` faults). */
export interface FixtureFault {
  readonly kind: 'timeout' | 'rate_limited' | 'transient' | 'invalid_output';
  readonly code: string;
}

export interface FixtureCall {
  readonly task: LlmTask;
  readonly requestKey: string;
}

export interface FixtureProviderOptions {
  readonly fixtures: LlmFixtureSet;
  /** The planted variant in force (set by the Facilitator's reset). */
  readonly variant: () => Variant;
  /** Configured latency (A-6): limits.fixture.latencyMs.llm; 0 in tests. */
  readonly latencyMs: number;
  /** Fixture-control hook: count the call, wait at a barrier, or return a fault to inject. */
  readonly onCall?: (call: FixtureCall) => FixtureFault | void | Promise<FixtureFault | void>;
}

export interface FixtureMiss {
  readonly task: LlmTask;
  readonly requestKey: string;
  readonly promptVersion: string;
  readonly model: string;
  readonly input: unknown;
}

export interface FixtureProvider extends LlmProvider {
  /** Requests that had no fixture, for the harness's "report keys" mode (plan §13.1). */
  misses(): readonly FixtureMiss[];
}

export function createFixtureProvider(_options: FixtureProviderOptions): FixtureProvider {
  return {
    name: 'fixture',
    complete: () => Promise.reject(new LlmProviderError('missing_fixture', false)),
    misses: () => [],
  };
}
