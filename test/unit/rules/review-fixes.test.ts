// Regression tests for the independent review of wp2-rules (items 1 and 4–8). Items 2 and 3 are held
// for the owner: their current behavior is pinned at the bottom so a change is deliberate.
import { describe, expect, it } from 'vitest';
import { availability } from '../../../server/rules/availability.ts';
import { findCitations } from '../../../server/rules/citations.ts';
import { classify } from '../../../server/rules/classification.ts';
import { citableFields } from '../../../server/rules/contractDiff.ts';
import { relevance, type RelevanceInput } from '../../../server/rules/relevance.ts';
import { pathMentions } from '../../../server/rules/text.ts';

const COMMIT = 'c'.repeat(40);
const cite = (content: string, fields: string[], path = 'src/C.tsx') =>
  findCitations({ files: [{ path, content, blobSha: 'b'.repeat(40) }], componentSha: COMMIT, responseIdentifiers: ['profile'], fields });

describe('review item 1: field names are fully escaped in the comment and string search', () => {
  it('a field with regex metacharacters doesn’t throw', () => {
    expect(() => cite('// a(b is here\n', ['a(b'])).not.toThrow();
  });

  it('"a+b" matches only itself, not "aab"', () => {
    expect(cite('// aab\n', ['a+b']).uncertainReads).toEqual([]);
  });
});

describe('review item 4: component_ref matches files by path or directory, and bounded paths in text', () => {
  const input = (pr: RelevanceInput['pr'], paths = ['frontend/src/profile']): RelevanceInput => ({
    pr,
    component: { name: 'Widget', paths, endpoints: [{ method: 'GET', pathTemplate: '/x/{id}' }], sources: [] },
    contract: { status: 'untouched', mappedOperationChanged: false },
    changedIdentifiers: [],
    mappingVerified: true,
    llmFallbackOnly: false,
  });

  it('a PR file inside a mapped directory is a component reference', () => {
    expect(relevance(input({ title: 't', body: '', files: [{ path: 'frontend/src/profile/Card.tsx', patch: null }] })).signals).toEqual(['component_ref']);
  });

  it('a sibling directory sharing the prefix is not', () => {
    expect(relevance(input({ title: 't', body: '', files: [{ path: 'frontend/src/profile-old/Card.tsx', patch: null }] })).signals).toEqual([]);
  });

  it('a longer path in the body is not a mention of the mapped path', () => {
    expect(relevance(input({ title: 't', body: 'see frontend/src/profile-old/Card.tsx', files: [] })).signals).toEqual([]);
    expect(relevance(input({ title: 't', body: 'see xfrontend/src/profile', files: [] })).signals).toEqual([]);
  });

  it('the mapped path (or a file under it) in the body is a mention', () => {
    expect(relevance(input({ title: 't', body: 'see frontend/src/profile.', files: [] })).signals).toEqual(['component_ref']);
    expect(relevance(input({ title: 't', body: 'see `frontend/src/profile/Card.tsx`', files: [] })).signals).toEqual(['component_ref']);
  });
});

describe('review item 5: endpoints written as full URLs', () => {
  it('keeps the path of an http(s) URL', () => {
    expect(pathMentions('calls https://api.example.invalid/users/{id} now')).toContain('/users/{}');
    expect(pathMentions('see http://localhost:3000/users/:id?x=1')).toContain('/users/{}');
  });
});

describe('review item 6: an apostrophe in JSX text doesn’t hide reads', () => {
  it('cites a read after "Don’t" in JSX text (.tsx)', () => {
    const src = "export const C = () => (\n  <p>Don't forget {profile.name}</p>\n);\n";
    expect(cite(src, ['name']).citations.map((c) => c.startLine)).toEqual([2]);
  });

  it('nested JSX inside an expression resumes code and text correctly', () => {
    const src = "const C = () => (\n  <ul>{items.map((i) => <li key={i}>It's {i}</li>)} {profile.name}</ul>\n);\nconst n = profile.name;\n";
    expect(cite(src, ['name']).citations.map((c) => c.startLine)).toEqual([2, 4]);
  });

  it('still treats a quote in code as a string', () => {
    expect(cite("const s = 'profile.name';\n", ['name']).citations).toEqual([]);
  });

  it('a comparison or generic in .tsx code is not JSX text', () => {
    const src = 'const a = useState<string>("x");\nif (a > b) { const n = profile.name; }\n';
    expect(cite(src, ['name']).citations.map((c) => c.startLine)).toEqual([2]);
  });
});

describe('review item 7: destructuring from an awaited or parenthesized receiver', () => {
  it.each(['const { name } = await profile;', 'const { name } = (profile);', 'const { name } = await (profile);'])('%s is cited on profile', (src) => {
    expect(cite(`${src}\n`, ['name'], 'src/c.ts').citations.map((c) => c.receiver)).toEqual(['profile']);
  });
});

describe('review item 8: an unparseable timestamp never looks available', () => {
  const NOW = '2026-11-29T12:00:00.000Z';
  it.each([
    [{ lastCheckedAt: 'not a time', lastFailedAt: null, deletedAt: null }],
    [{ lastCheckedAt: '2026-11-29T11:59:00Z', lastFailedAt: 'garbage', deletedAt: null }],
  ])('%j → unavailable', (subject) => {
    expect(availability([subject], NOW, 15)).toBe('unavailable');
  });

  it('an unparseable "now" → unavailable', () => {
    expect(availability([{ lastCheckedAt: NOW, lastFailedAt: null, deletedAt: null }], 'nope', 15)).toBe('unavailable');
  });
});

describe('held for the owner (items 2 and 3): current behavior, pinned', () => {
  it('item 2: a removed endpoint or a changed method has no citable field, so it is at most Potentially breaking', () => {
    expect(citableFields([{ kind: 'path_changed', old: '/a', new: null, possibleRename: false }])).toEqual([]);
    expect(citableFields([{ kind: 'method_changed', old: 'GET', new: 'POST', possibleRename: false }])).toEqual([]);
    expect(classify({ changedElements: [{ kind: 'path_changed' }], citationCount: 0, uncertainReasons: ['no_reference_found'] }, 'affects_main_merged')).toEqual({
      classification: 'potentially_breaking',
      certainty: 'impact_uncertain',
    });
  });

  it('item 3: a type or required change alone is Unknown (no_verifiable_change)', () => {
    expect(classify({ changedElements: [], citationCount: 0, uncertainReasons: ['no_verifiable_change'] }, 'may_affect_open')).toEqual({
      classification: 'unknown',
      certainty: 'impact_uncertain',
    });
  });
});
