// The golden harness (plan §13.2): the whole app in-process from the composition root in fixture mode,
// with in-memory SQLite (or a temporary database file), the fake clock, the fixture ports behind the
// fixture-control interface, the fixture or draft LLM provider, call counters and captured logs.
// Assertions use the item DTOs from queries/, the same ones the API returns. Test-only scenario changes
// go through the timeline API or scripted LLM outputs; nothing live is recorded (R2-13).
//
// WP5 wires createGoldenHarness() to server/main.ts. Until then it rejects with HarnessNotWiredError,
// and every golden test of tiers A–E is an `it.todo('[awaits WP5] …')`.
import type { LimitsConfig } from '#shared/config.ts';
import type { RunSnapshot } from '#shared/dto/runs.ts';
import type { LlmTask, Variant } from '#shared/enums.ts';
import type { HumanCommands, HumanContext } from '../../../server/commands/human-api.ts';
import type { Queries } from '../../../server/queries/api.ts';
import type { FixtureControl } from '../../../server/sources/fixture/control.ts';
import { fixturePersonas, loadScenario, tasksOf, type RecordedLlmCall, type Scenario } from '../../../scripts/fixture-tools.ts';

/** The fake clock at reset unless a test says otherwise. Fixture times are offsets from it. */
export const DEFAULT_RESET_AT = '2026-11-30T09:00:00.000Z';

export interface HarnessOptions {
  /** Default 'none'. */
  readonly variant?: Variant;
  /** The facilitator's study persona lock; default none (persona selection). */
  readonly studyPersona?: string | null;
  /**
   * 'fixture' (default): WP3's fixture provider replays fixtures/llm by requestKey, the merge gate.
   * 'drafts': the DraftLlmProvider answers from fixtures/llm-drafts and records every call (report keys).
   */
  readonly llm?: 'fixture' | 'drafts';
  /** The fake clock at reset; default DEFAULT_RESET_AT (E-9 moves it 30 days later). */
  readonly resetAt?: string;
  /** Adjust limits.json for a test (page cap, known-thread budget, judging cap, TTL, spend cap). */
  readonly limits?: (defaults: LimitsConfig) => LimitsConfig;
  /** A database file for restart and canary tests; default in-memory. */
  readonly databaseFile?: string;
}

/** A test-only LLM answer, used before the fixture provider (e.g. after a timeline mutation). */
export interface ScriptedLlmOutput {
  readonly task: LlmTask;
  readonly match: (input: unknown) => boolean;
  readonly output: unknown | ((input: unknown) => unknown);
  /** How many matching calls it answers; default unlimited. */
  readonly times?: number;
}

export interface HarnessLlm {
  /** Every request the provider received since the last clear(), with its real requestKey. */
  calls(): readonly RecordedLlmCall[];
  script(entry: ScriptedLlmOutput): void;
  clear(): void;
}

/** A run that hasn't finished yet, for barrier tests (plan §13.2; Tier D). */
export interface RunHandle {
  readonly runId: string;
  snapshot(): RunSnapshot;
  finished(): Promise<RunSnapshot>;
}

export interface GoldenHarness {
  readonly scenario: Scenario;
  /** Timeline mutations, faults, barriers, call counters and the fake clock (WP0's fixture control). */
  readonly control: FixtureControl;
  /** The item DTO projections the API returns. */
  readonly queries: Queries;
  readonly human: HumanCommands;
  readonly llm: HarnessLlm;
  readonly logs: { lines(): readonly string[]; clear(): void };
  readonly databaseFile: string | null;
  epoch(): number;
  /** A human-command context for a persona at the current epoch. */
  ctx(personaId: string): HumanContext;
  /** The facilitator's reset: epoch + 1, app tables cleared, the fixture baseline loaded. */
  reset(options?: { variant?: Variant; studyPersona?: string | null }): Promise<void>;
  catchup(personaId: string, taskId: number, options?: { since?: string }): Promise<RunSnapshot>;
  startCatchup(personaId: string, taskId: number, options?: { since?: string }): Promise<RunHandle>;
  scan(personaId: string, options?: { since?: string }): Promise<RunSnapshot>;
  startScan(personaId: string, options?: { since?: string }): Promise<RunHandle>;
  /** POST /api/assessments/retry for one pair (explain/retry run). */
  retry(personaId: string, input: { prNumber: number; componentId: string; taskId: number; runId: string }): Promise<RunSnapshot>;
  /** Drops every in-memory structure (runs, continuations, caches) and keeps the database. */
  restart(): Promise<void>;
  close(): Promise<void>;
}

export class HarnessNotWiredError extends Error {
  constructor() {
    super('[awaits WP5] the golden harness needs the composition root (server/main.ts)');
    this.name = 'HarnessNotWiredError';
  }
}

export type HarnessFactory = (options?: HarnessOptions) => Promise<GoldenHarness>;

export const createGoldenHarness: HarnessFactory = async () => {
  throw new HarnessNotWiredError();
};

/** Variants the report-keys run covers (5b joined with the approved UD-30 amendment, plan §13.0). */
export const REPORT_KEYS_VARIANTS: readonly Variant[] = ['none', '5a', '5b'];

/**
 * Report keys (plan §13.1): run the base scenario once per variant with the draft provider and return
 * every recorded call; `node scripts/fixture-tools.ts materialize <file>` then writes fixtures/llm and
 * fixtures/variants named by the real request keys. Every persona's tasks are caught up, then a scan
 * runs, then the tasks again, so both "a catch-up created the decision" and "a scan created it" paths
 * (and the known-pair judging that follows a scan, §14.39) are recorded.
 */
export async function reportKeys(create: HarnessFactory): Promise<RecordedLlmCall[]> {
  const scenario = loadScenario();
  const tasks = fixturePersonas().flatMap((p) => tasksOf(scenario, p.id).map((task) => ({ persona: p.id, task })));
  const scanner = fixturePersonas()[0]!.id;
  const calls: RecordedLlmCall[] = [];
  for (const variant of REPORT_KEYS_VARIANTS) {
    const harness = await create({ variant, llm: 'drafts' });
    try {
      for (const { persona, task } of tasks) await harness.catchup(persona, task);
      await harness.scan(scanner);
      for (const { persona, task } of tasks) await harness.catchup(persona, task);
      calls.push(...harness.llm.calls());
    } finally {
      await harness.close();
    }
  }
  return calls;
}
