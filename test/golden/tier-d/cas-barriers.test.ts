// Golden tests, tier D (plan §13.3): compare-and-swap barriers. Each needs WP5's pipeline through the golden harness
// (test/golden/harness), so each is a todo until WP5 tier 5.D turns it green. Row numbers are design §14's
// "Required proof" rows as numbered in plan Appendix A.
import { describe, it } from 'vitest';

describe("Barriers (fixture control)", () => {
  it.todo("[awaits WP5] §14.19: with barriers, an old analysis finishing after a same-timestamp edit, a reaction removal, a force-push, a mapping change, a component edit or a task unlink is discarded (Partial, cursor kept); two personas on one PR both end with the card; a scan overlapping a catch-up");
  it.todo("[awaits WP5] §14.57: a delayed older fetch's install is refused and the run ends Partial; a PR body edit adding DEC-n discards a run that analyzed the old body");
  it.todo("[awaits WP5] §14.72: a merge with an unchanged head installs a new PR observation; \"Affects main · merged\", no review re-opened, and no PR-state or classification words in the reused explanation");
  it.todo("[awaits WP5] §14.79: a merge during a run discards that run's cards for the PR (Partial)");
});
