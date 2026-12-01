import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Clock } from '#shared/clock.ts';
import { limitsConfigSchema, rosterConfigSchema, rulesConfigSchema, sourcesConfigSchema, type LimitsConfig } from '#shared/config.ts';
import type { Variant } from '#shared/enums.ts';
import { createAdminCommands, createHumanCommands } from './commands/human-api.ts';
import { createPipelineCommands } from './commands/pipeline-api.ts';
import { createSpendCommands } from './commands/spend-api.ts';
import { createApp, type AppConfig } from './http/app.ts';
import { createLlmGateway } from './llm/gateway.ts';
import { createFixtureProvider, indexLlmFixtures, type FixtureFile } from './llm/providers/fixture.ts';
import { LlmProviderError, type LlmProvider } from './llm/providers/provider.ts';
import { createPipeline } from './pipeline/index.ts';
import { createQueries } from './queries/api.ts';
import { createRawCache, pullKey, threadKey } from './sources/cache.ts';
import { realClock } from './sources/clock.ts';
import { loadFixtureScenario } from './sources/fixture/load.ts';
import { createFixtureSources } from './sources/fixture/sources.ts';
import { createUrlBuilders } from './sources/urls.ts';
import { openStore } from './store/db.ts';
import { assertVolumeMarker } from './store/volume.ts';

const root = join(import.meta.dirname, '..');
const fixtures = join(root, 'fixtures');
const readJson = (path: string): unknown => JSON.parse(readFileSync(path, 'utf8'));

function loadLlmFixtures(): FixtureFile[] {
  const files: FixtureFile[] = [];
  function walk(dir: string) {
    const fullPath = join(fixtures, dir);
    if (!existsSync(fullPath)) return;
    for (const entry of readdirSync(fullPath, { withFileTypes: true })) {
      const path = `${dir}/${entry.name}`;
      if (entry.isDirectory()) walk(path);
      else if (entry.isFile() && entry.name.endsWith('.json')) files.push({ path, content: readJson(join(fixtures, path)) });
    }
  }
  walk('llm');
  walk('variants');
  return files;
}

interface ApplicationOptions {
  databaseFile: string;
  clock?: Clock;
  limits?: (defaults: LimitsConfig) => LimitsConfig;
  latency?: boolean;
  variant?: Variant;
  studyPersonaId?: string | null;
  provider?: (provider: LlmProvider) => LlmProvider;
  http: Pick<AppConfig, 'accessCode' | 'adminCode' | 'cookieSecret' | 'trustedProxies' | 'staticDir'>;
  logStream?: { write(line: string): void };
}

/** The fixture-mode composition root shared by the CLI and the golden harness. */
export function createApplication(options: ApplicationOptions) {
  const clock = options.clock ?? realClock;
  const defaults = limitsConfigSchema.parse(readJson(join(root, 'config/limits.json')));
  const limits = options.limits ? options.limits(defaults) : defaults;
  const roster = rosterConfigSchema.parse(readJson(join(root, 'config/roster.json')));
  const sourceConfig = sourcesConfigSchema.parse(readJson(join(root, 'config/sources.json')));
  const source = sourceConfig.fixture;
  const rules = rulesConfigSchema.parse(readJson(join(root, 'config/rules.json')));
  const cache = createRawCache({ clock, ttlMinutes: limits.evidence.ttlMinutes });
  const llmFixtures = indexLlmFixtures(loadLlmFixtures());
  const baseline = readJson(join(fixtures, 'baselines/fixture.json'));
  const scenario = loadFixtureScenario(join(fixtures, 'scenario'));
  const urls = createUrlBuilders({
    slackWorkspaceDomain: source.slack.workspaceDomain,
    githubOwner: source.github.owner,
    githubRepo: source.github.repo,
  });
  let onReset = () => {};
  const store = openStore(options.databaseFile, {
    limits, roster, sources: sourceConfig,
    loadBaseline: (mode) => mode === 'fixture' ? baseline : null,
    onReset: () => onReset(),
    display: {
      pr: (number) => cache.pulls.get(pullKey(number))?.pull ?? null,
      threadAuthors: (channelId, rootTs) => {
        const messages = cache.threads.get(threadKey(channelId, rootTs));
        return messages ? Object.fromEntries(messages.map((message) => [message.ts, message.user])) : null;
      },
      slackThreadUrl: urls.slackPermalink,
      prUrl: urls.pullRequest,
    },
  });
  try {
    const queries = createQueries(store, clock);
    const admin = createAdminCommands(store, clock);
    const human = createHumanCommands(store, clock);
    if (queries.getSettings().epoch === 0) {
      const seeded = admin.reset({ mode: 'fixture', variant: options.variant ?? 'none', studyPersonaId: options.studyPersonaId ?? null });
      if (!seeded.ok) throw new Error(`Fixture baseline setup failed (${seeded.code}).`);
    }
    const resetAt = (): string => (
      store.db.prepare("SELECT value FROM app_setting WHERE key = 'reset_at'").pluck().get() as string | undefined
    ) ?? clock.now();
    const latencyMs = options.latency === false ? { github: 0, slack: 0, llm: 0 } : limits.fixture.latencyMs;
    const fixture = createFixtureSources({ scenario, sources: source, clock, resetAt: resetAt(), historyPageSize: limits.slack.historyPageSize, latencyMs: { ...latencyMs, llm: 0 } });
    const fixtureProvider = createFixtureProvider({
      fixtures: llmFixtures, variant: () => queries.getSettings().variant, latencyMs: latencyMs.llm,
      onCall: ({ task, signal }) => {
        signal.throwIfAborted();
        return fixture.gate.run({ port: 'llm', method: task }, () => undefined, (fault) => {
          const kind = fault.port === 'llm' ? fault.kind : 'transient';
          return new LlmProviderError(kind, kind === 'timeout' || kind === 'invalid_output', 'Fixture provider fault');
        });
      },
    });
    const llm = createLlmGateway({
      provider: options.provider ? options.provider(fixtureProvider) : fixtureProvider,
      spend: createSpendCommands(store, clock), model: limits.llm.model.fixture, limits, rules,
    });
    const pipeline = createPipeline({
      clock, cache, queries, llm, limits, roster, rules, sources: source,
      github: fixture.github, slack: fixture.slack, urls, commands: createPipelineCommands(store, clock),
    });
    onReset = () => {
      pipeline.reset();
      cache.clear();
      llm.clearCache();
      fixture.reset(resetAt());
    };
    const app = createApp({
      clock, queries, admin, pipeline, config: { ...options.http, roster, limits },
      dbHealthy: () => store.db.prepare('SELECT 1').pluck().get() === 1,
      ...(options.logStream ? { logStream: options.logStream } : {}),
    });
    app.addHook('onClose', async () => {
      await pipeline.close();
      store.db.close();
    });
    return { app, admin, human, queries, pipeline, fixture };
  } catch (error) {
    store.db.close();
    throw error;
  }
}

function required(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`Set ${name} before starting the server.`);
  return value;
}

async function main() {
  const production = process.env.NODE_ENV === 'production';
  const dataDir = process.env.DATA_DIR ?? (production ? '/data' : root);
  if (production) assertVolumeMarker(dataDir);
  if (process.env.MODE && process.env.MODE !== 'fixture') throw new Error('The server currently supports MODE=fixture.');
  const trustedProxies = process.env.TRUSTED_PROXIES?.split(',').map((item) => item.trim()).filter(Boolean);
  const runtime = createApplication({
    databaseFile: process.env.DATABASE_FILE ?? (production ? join(dataDir, 'caac.sqlite') : ':memory:'),
    http: {
      accessCode: required('ACCESS_CODE'), adminCode: required('ADMIN_CODE'), cookieSecret: required('SESSION_SECRET'),
      staticDir: join(root, 'dist/client'),
      ...(trustedProxies?.length ? { trustedProxies } : {}),
    },
    logStream: process.stdout,
  });
  try {
    await runtime.app.listen({ host: process.env.HOST ?? '0.0.0.0', port: Number(process.env.PORT ?? '8080') });
  } catch (error) {
    await runtime.app.close();
    throw error;
  }
  for (const signal of ['SIGINT', 'SIGTERM'] as const) process.once(signal, () => void runtime.app.close());
}

if (import.meta.main) {
  void main().catch((error: unknown) => {
    process.stderr.write(`${error instanceof Error ? error.message : 'Server startup failed.'}\n`);
    process.exitCode = 1;
  });
}
