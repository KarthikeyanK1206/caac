// The browser halves of WP6's tests (plan §12 "Tests first": E2E tests written now, tagged
// [awaits WP5]). They need the real server in fixture mode and a real browser (Playwright + axe), which
// arrive with WP5 tier 5.G; e2e/ is outside the client lane, so they are recorded here as todos that
// 5.G turns into Playwright specs.
import { describe, it } from 'vitest';

describe('E2E (Playwright, fixture mode)', () => {
  it.todo('[awaits WP5] §14.27 / T4: keyboard-only core flow — task picker → cards → evidence → review buttons, arrow keys in lists, Esc closes panels, visible focus ring');
  it.todo('[awaits WP5] §14.27 / T4: landmarks and the live region announce stages, arriving cards, the end of a run incl. Partial, and a failed re-check — never a successful one');
  it.todo('[awaits WP5] §14.27 / T3: axe in a real browser, colour contrast included, on every screen');
  it.todo('[awaits WP5] §14.27 / T4: stacked chips are read in their visual order (accessibility tree order = layout order)');
  it.todo('[awaits WP5] §14.87 / T1: a rejected link with both warnings stacks them under its earlier-state chip; a deleted thread shows the DR4-2 notice');
  it.todo('[awaits WP5] §14.87 / T2: an expired item shows "Checking evidence…" while it re-fetches, then enables or shows "Evidence unavailable: retry first"; a refused save shows DR4-4\'s notice with focus');
  it.todo('[awaits WP5] §14.24: every design §13.3 state renders its exact copy and next action against the fixture server');
  it.todo('[awaits WP5] §14.26: the UI offers exactly the API\'s actions in each availability state, and keyboard users reach the disabled actions and hear the reason');
  it.todo('[awaits WP5] §14.44: a changed decision shows the same state on the Status cell, discussion row, link headline and queue item, end to end');
});
