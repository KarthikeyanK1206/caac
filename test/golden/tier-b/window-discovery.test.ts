// Golden tests, tier B (plan §13.3): window and discovery. Each needs WP5's pipeline through the golden harness
// (test/golden/harness), so each is a todo until WP5 tier 5.B turns it green. Row numbers are design §14's
// "Required proof" rows as numbered in plan Appendix A.
import { describe, it } from 'vitest';

describe("Window, cursor and discovery", () => {
  it.todo("[awaits WP5] §14.6: a Slack failure makes the run Partial; the next window starts at the old point and shows the missed thread");
  it.todo("[awaits WP5] §14.8: a reply in the window on a root older than the window (inside the 30-day lookback) is found");
  it.todo("[awaits WP5] §14.20: the first-run window_start persists across a Partial run");
  it.todo("[awaits WP5] §14.32: an unthreaded proposal, an old referenced thread and a history longer than one run are found with truthful Partial coverage; Retry twice with a restart between gives full coverage and the cursor at the first post-restart run's bound; 11 known threads with budget 10 are all read within two runs");
  it.todo("[awaits WP5] §14.33: from a Monday cursor, a Friday-only custom run then an automatic run shows the Tuesday item; a first-ever custom run persists window_start; overlapping custom and automatic runs");
  it.todo("[awaits WP5] §14.34: two overlapping tasks with disjoint windows keep exact saved views across a restart (incl. empty and Partial runs); superseded and explain runs never overwrite them");
  it.todo("[awaits WP5] §14.45: after a page-cap Partial, Refresh resumes the bookmark (also inside one oversized slice) and lands the cursor on the bound of the run that began it");
  it.todo("[awaits WP5] §14.46: 11 known threads with budget 10 are all refreshed within two runs; after cache expiry an edit to an older cited reply shows \"Changed since analysis\"");
  it.todo("[awaits WP5] §14.59 (W1, UD-25): Partial at U1, a reply between U1 and U2, Refresh at U2: the cursor lands on U1 and the next catch-up shows the reply");
  it.todo("[awaits WP5] §14.60: linking a second component discards the continuation; Refresh reads from window_start and finds the thread about it");
  it.todo("[awaits WP5] §14.61: budget 1 with one always-failing known thread still rotates through the others; the failing thread shows \"Evidence unavailable\"");
  it.todo("[awaits WP5] §14.74 (X1): a known thread failing with a non-\"not found\" error leaves the automatic run Ready with N of M; a failing window thread still makes it Partial");
  it.todo("[awaits WP5] §14.75 (X7): a candidate PR linking a deleted thread gives Ready twice; a lost channel stays Partial and never shows \"Deleted in Slack\"");
  it.todo("[awaits WP5] §14.85: a Friday-only custom catch-up interrupted by a restart retries from Friday, and the reverse date order");
});
