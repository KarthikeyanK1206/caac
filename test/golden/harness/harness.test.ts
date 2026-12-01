// The golden harness's own helpers (plan §13.2): the fixture personas, Alex's tasks, the report-keys
// procedure, and the not-yet-wired factory. The smoke test runs a real reset against WP4's store.
import { describe, expect, it } from 'vitest';
import type { RunSnapshot } from '#shared/dto/runs.ts';
import { fixturePersona, fixturePersonas, loadScenario, studyPersonaId, tasksOf, type RecordedLlmCall } from '../../../scripts/fixture-tools.ts';
import { harness as commandsHarness, ok } from '../../commands/harness.ts';
import { createGoldenHarness, HarnessNotWiredError, REPORT_KEYS_VARIANTS, reportKeys, type GoldenHarness, type HarnessOptions } from './index.ts';

const scenario = loadScenario();

describe('fixture personas (A-5, A-8)', () => {
  it('Alex, Priya and Sam each have a fixture Slack user ID and GitHub login', () => {
    expect(fixturePersonas().map((p) => p.displayName)).toEqual(['Alex', 'Priya', 'Sam']);
    for (const p of fixturePersonas()) {
      expect(p.slackUserId).toMatch(/^U[A-Z0-9]+$/);
      expect(p.githubLogin.length).toBeGreaterThan(0);
    }
  });

  it('the study persona is Alex (runbook Part E)', () => {
    expect(fixturePersona(studyPersonaId()).displayName).toBe('Alex');
  });

  it('tasks are the open issues assigned to the persona\'s login: Alex #1, #2 and #4, Priya #3, Sam none', () => {
    expect(tasksOf(scenario, 'alex')).toEqual([1, 2, 4]);
    expect(tasksOf(scenario, 'priya')).toEqual([3]);
    expect(tasksOf(scenario, 'sam')).toEqual([]);
  });
});

describe('createGoldenHarness', () => {
  it('says plainly that it waits for WP5\'s composition root', async () => {
    await expect(createGoldenHarness()).rejects.toBeInstanceOf(HarnessNotWiredError);
    await expect(createGoldenHarness()).rejects.toThrow('[awaits WP5]');
  });

  it('smoke: reset loads the fixture baseline (three mappings, task links #1, #2 and #4, DEC-1 Confirmed by Priya on version 1) and leaves the ops tables alone', () => {
    const h = commandsHarness({ baseline: () => scenario.baseline });
    expect(ok(h.spend.reserveSpend({ runId: null, purpose: 'explain_impact', model: 'fixture-model-1', maxInputTokens: 10, maxOutputTokens: 10, reservedMaxCost: 0.01 })).reserved).toBe(true);
    ok(h.admin.reset({ mode: 'fixture', variant: 'none', studyPersonaId: 'alex' }));
    expect(h.count('component')).toBe(3);
    expect(h.rows<{ task_id: number }>('SELECT task_id FROM task_component ORDER BY task_id').map((r) => r.task_id)).toEqual([1, 2, 4]);
    expect(h.row<{ id: string; version: number; human_status: string | null }>('SELECT id, version, human_status FROM decision')).toMatchObject({ id: 'DEC-1', version: 1, human_status: 'confirmed' });
    expect(h.count('llm_ledger')).toBe(1);
  });
});

describe('reportKeys (the "report keys" mode that names the LLM fixtures, plan §13.1)', () => {
  /** A fake harness that logs what reportKeys asks of it and hands back one recorded call per catch-up. */
  function fakeFactory(log: string[]) {
    return async (options: HarnessOptions = {}): Promise<GoldenHarness> => {
      const variant = options.variant ?? 'none';
      log.push(`create ${variant} ${options.llm ?? 'fixture'}`);
      const calls: RecordedLlmCall[] = [];
      const snapshot = {} as RunSnapshot;
      const harness = {
        llm: { calls: () => calls, script: () => undefined, clear: () => undefined },
        reset: async () => void log.push('reset'),
        catchup: async (persona: string, task: number) => {
          log.push(`catchup ${persona} #${task}`);
          calls.push({ task: 'extract_decisions', requestKey: 'k'.repeat(64), promptVersion: 'p', model: 'm', input: { task }, variant });
          return snapshot;
        },
        scan: async (persona: string) => {
          log.push(`scan ${persona}`);
          return snapshot;
        },
        close: async () => void log.push('close'),
      };
      return harness as unknown as GoldenHarness;
    };
  }

  it('runs every persona\'s tasks, then a scan, then the tasks again, once per variant, with the draft provider', async () => {
    const log: string[] = [];
    const calls = await reportKeys(fakeFactory(log));
    const perVariant = (v: string) => [
      `create ${v} drafts`,
      'catchup alex #1',
      'catchup alex #2',
      'catchup alex #4',
      'catchup priya #3',
      'scan alex',
      'catchup alex #1',
      'catchup alex #2',
      'catchup alex #4',
      'catchup priya #3',
      'close',
    ];
    expect(REPORT_KEYS_VARIANTS).toEqual(['none', '5a', '5b']);
    expect(log).toEqual(REPORT_KEYS_VARIANTS.flatMap(perVariant));
    expect(calls.map((c) => c.variant)).toEqual(REPORT_KEYS_VARIANTS.flatMap((v) => Array<string>(8).fill(v)));
  });
});
