// Canary (design §14 row 38, R2-13; plan §13.4): an off-script synthetic canary placed next to the
// approved scenario data in a test-only overlay never reaches fixtures/, the database file or the logs,
// and the offline scenario still passes. The end-to-end run needs WP5's pipeline; what can be proved
// now is that no recording code exists and that no canary-shaped string was ever committed.
import { randomUUID } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';
import { FIXTURES_DIR, REPO_ROOT, treeHash } from '../../scripts/fixture-tools.ts';

/** The canary prefix, assembled at runtime so the repository never contains it as a literal. */
const CANARY_PREFIX = ['caac', 'canary'].join('-');
const CANARY_PATTERN = new RegExp(`${CANARY_PREFIX}-[0-9a-f]{8}-`, 'i');

/** A fresh canary for one run: off-script text that must never be stored, recorded or logged. */
function makeCanary(): string {
  return `${CANARY_PREFIX}-${randomUUID()}`;
}

function files(dir: string, keep: (path: string) => boolean): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const path = join(dir, e.name);
    if (e.isDirectory()) return ['node_modules', '.git', 'samples'].includes(e.name) ? [] : files(path, keep);
    return keep(path) ? [path] : [];
  });
}

/** File-writing APIs of node:fs and node:fs/promises. */
const FS_WRITES = /\b(writeFile|writeFileSync|appendFile|appendFileSync|createWriteStream|copyFile|copyFileSync|cp|cpSync|rename|renameSync|mkdir|mkdirSync|rm|rmSync|unlink|unlinkSync|symlink|symlinkSync|truncate|truncateSync)\b/;
const IMPORTS_FS = /from\s+['"](?:node:)?fs(?:\/promises)?['"]|require\(\s*['"](?:node:)?fs/;

describe('no recording code (R2-13; plan §13.4 "no code path can write into fixtures/")', () => {
  const serverFiles = files(join(REPO_ROOT, 'server'), (p) => /\.(ts|tsx)$/.test(p));

  it('sources/ and llm/ (the modules that read fixtures) never use a file-writing API', () => {
    const offenders = serverFiles
      .filter((f) => /server\/(sources|llm)\//.test(f))
      .filter((f) => {
        const text = readFileSync(f, 'utf8');
        return IMPORTS_FS.test(text) && FS_WRITES.test(text);
      })
      .map((f) => relative(REPO_ROOT, f));
    expect(offenders).toEqual([]);
  });

  it('no server file both names the fixtures folder and uses a file-writing API', () => {
    const offenders = serverFiles
      .filter((f) => {
        const text = readFileSync(f, 'utf8');
        return /['"`/]fixtures\b/.test(text) && IMPORTS_FS.test(text) && FS_WRITES.test(text);
      })
      .map((f) => relative(REPO_ROOT, f));
    expect(offenders).toEqual([]);
  });

  it('the scripts that touch fixtures/ write only derived fields and materialized LLM fixtures, never source data', () => {
    // fixture-tools is the one writer: `generate` rewrites derived fields from the hand-written files,
    // `materialize` writes fixtures/llm and fixtures/variants from drafts. Neither has a Slack, GitHub or
    // OpenAI client; this guards that no live client is ever imported there.
    const text = readFileSync(join(REPO_ROOT, 'scripts/fixture-tools.ts'), 'utf8');
    const imports = [...text.matchAll(/^import[^;]*from\s+['"]([^'"]+)['"]/gm)].map((m) => m[1]);
    expect(imports.filter((i) => /@slack\/|octokit|openai|^(node:)?(https?|net|tls)$/i.test(i!))).toEqual([]);
    expect(text).not.toMatch(/\bfetch\(/);
  });
});

describe('canary strings', () => {
  it('a canary is fresh per run and never appears in fixtures/, config/, server/, client/ or shared/', () => {
    expect(makeCanary()).not.toBe(makeCanary());
    expect(makeCanary()).toMatch(CANARY_PATTERN);
    const scanned = ['fixtures', 'config', 'server', 'client', 'shared'].flatMap((d) => files(join(REPO_ROOT, d), () => true));
    expect(scanned.length).toBeGreaterThan(0);
    for (const f of scanned) expect(CANARY_PATTERN.test(readFileSync(f, 'utf8')), relative(REPO_ROOT, f)).toBe(false);
  });

  it('the fixtures tree hash is stable, so a changed hash after a run would show a write', () => {
    expect(treeHash(FIXTURES_DIR)).toBe(treeHash(FIXTURES_DIR));
  });

  it.todo(
    '[awaits WP5] §14.38: with a canary overlay (a Slack reply and a PR body edit through the timeline API) and a file database, reset + every Alex catch-up + scan in fixture mode: fixtures/ keeps its tree hash, the database file (and its WAL) and the captured logs never contain the canary, and S-1…S-4 still show their expected cards',
  );
});
