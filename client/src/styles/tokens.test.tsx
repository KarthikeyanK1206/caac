// §13.2 design tokens (D8) and the contrast rule ("all text colours are at least 4.5:1 on white"), plus
// D9 item 2's focus ring. jsdom has no layout, so colour contrast is checked here on the token table;
// the in-browser axe contrast check runs in E2E (awaits WP5 5.G).
import { describe, expect, it } from 'vitest';

// Vitest replaces CSS imports (even ?raw) with empty strings, so the test reads the files from disk.
const fsModule = 'node:fs';
const { readFileSync } = (await import(/* @vite-ignore */ fsModule)) as { readFileSync: (path: string, encoding: 'utf8') => string };
const here = (import.meta as ImportMeta & { dirname: string }).dirname;
const tokensCss = readFileSync(`${here}/tokens.css`, 'utf8');
const appCss = readFileSync(`${here}/app.css`, 'utf8');

function tokens(): Map<string, string> {
  const root = /:root\s*{([^}]*)}/.exec(tokensCss)?.[1] ?? '';
  return new Map([...root.matchAll(/(--[a-z0-9-]+)\s*:\s*([^;]+);/g)].map((m) => [m[1] as string, (m[2] as string).trim()]));
}

function luminance(hex: string): number {
  const n = hex.replace('#', '');
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(n.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * (r as number) + 0.7152 * (g as number) + 0.0722 * (b as number);
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}

const EXPECTED = {
  '--bg': '#FFFFFF',
  '--surface': '#F7F8FA',
  '--border': '#E3E6EB',
  '--text': '#1A1D23',
  '--text-muted': '#5B6270',
  '--accent': '#2457D6',
  '--ok': '#1E7F4F',
  '--warn': '#B25E09',
  '--danger': '#B42318',
  '--diff-add': '#E8F5EC',
  '--diff-remove': '#FBEAEA',
};

describe('design tokens (§13.2)', () => {
  it('defines every §13.2 colour as a CSS variable with its exact value', () => {
    const t = tokens();
    for (const [name, value] of Object.entries(EXPECTED)) expect(t.get(name)?.toUpperCase(), name).toBe(value);
  });

  it('defines the spacing scale, radii and the popover shadow', () => {
    const t = tokens();
    expect([1, 2, 3, 4, 5, 6].map((i) => t.get(`--space-${i}`))).toEqual(['4px', '8px', '12px', '16px', '24px', '32px']);
    expect(t.get('--radius-control')).toBe('6px');
    expect(t.get('--radius-card')).toBe('8px');
    expect(t.get('--shadow-popover')).toBe('0 4px 12px rgba(0,0,0,.08)');
  });

  it('uses IBM Plex Sans 16/1.5 for the UI and IBM Plex Mono 14px with tabular numerals for code', () => {
    const t = tokens();
    expect(t.get('--font-ui')).toMatch(/^'IBM Plex Sans'/);
    expect(t.get('--font-code')).toMatch(/^'IBM Plex Mono'/);
    expect(t.get('--font-size-body')).toBe('16px');
    expect(t.get('--line-height-body')).toBe('1.5');
    expect(t.get('--font-size-code')).toBe('14px');
    expect([t.get('--font-size-h2'), t.get('--font-size-h1')]).toEqual(['20px', '24px']);
    expect(appCss).toMatch(/font-variant-numeric:\s*tabular-nums/);
  });

  // §13.2 requires 4.5:1 on white. Status text sits on --bg only; --warn on --surface is 4.4:1, so the
  // app never puts a warning chip on --surface (selected rows keep a white background).
  const PAIRS = [
    ...['--text', '--text-muted', '--accent', '--ok', '--warn', '--danger'].map((fg) => [fg, '--bg'] as const),
    ...['--text', '--text-muted', '--accent', '--ok', '--danger'].map((fg) => [fg, '--surface'] as const),
  ];
  it.each(PAIRS)('%s on %s is at least 4.5:1', (fg, bg) => {
    const t = tokens();
    expect(contrast(t.get(fg) as string, t.get(bg) as string)).toBeGreaterThanOrEqual(4.5);
  });

  it.each(['--diff-add', '--diff-remove'])('--text on %s is at least 4.5:1', (bg) => {
    const t = tokens();
    expect(contrast(t.get('--text') as string, t.get(bg) as string)).toBeGreaterThanOrEqual(4.5);
  });

  it('draws a visible focus ring: 2px --accent outline with a 2px offset (D9 item 2)', () => {
    const rule = /:focus-visible\s*{([^}]*)}/.exec(appCss)?.[1] ?? '';
    expect(rule).toMatch(/outline:\s*2px solid var\(--accent\)/);
    expect(rule).toMatch(/outline-offset:\s*2px/);
  });

  it('never uses shadows except on popovers', () => {
    const shadows = [...appCss.matchAll(/box-shadow:\s*([^;]+);/g)].map((m) => m[1]);
    expect(shadows.every((s) => s === 'var(--shadow-popover)' || s === 'none')).toBe(true);
  });
});
