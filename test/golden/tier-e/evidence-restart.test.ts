// Golden tests, tier E (plan §13.3): evidence, deletion and restart. Each needs WP5's pipeline through the golden harness
// (test/golden/harness), so each is a todo until WP5 tier 5.E turns it green. Row numbers are design §14's
// "Required proof" rows as numbered in plan Appendix A.
import { describe, it } from 'vitest';

describe("Evidence and restart", () => {
  it.todo("[awaits WP5] §14.47: the Partial banner lists \"GitHub couldn't be reached. Slack results are shown.\" and the page-cap line once each with one Refresh; a no-mapping run shows only its card");
  it.todo("[awaits WP5] §14.65: opening a citation at an older component commit records availability only; the current observation stays at head");
  it.todo("[awaits WP5] §14.76 (X9): a deleted known thread shows \"Deleted in Slack\" and Set status works; a deleted cited reply shows \"Deleted in Slack\" and \"Changed since analysis\"");
  it.todo("[awaits WP5] §14.80 (X-5): after a restart, S-3's saved impact still shows \"Evidence unavailable\"");
  it.todo("[awaits WP5] §14.12 (Should): expanding the full evidence records \"expanded full evidence\"");
});

describe("\u00a714.24 golden half: each design \u00a713.3 state carries its exact vocabulary label in the DTO", () => {
  it.todo("[awaits WP5] Catch-up, no task picked: the picker prompt and the no-tasks state");
  it.todo("[awaits WP5] Catch-up run: the empty state, Failed (All updates without AI), Interrupted, the freshness and coverage line, \"You're caught up\", the Partial banner and the dropped-explanation card");
  it.todo("[awaits WP5] Catch-up, no mapping: \"Limited task context\" card");
  it.todo("[awaits WP5] PR-state labels: all four, with a neutral classification beside the last two (DR4-6)");
  it.todo("[awaits WP5] AI budget reached: \"AI analysis is paused for today. …\" with facts kept and \"Impact uncertain\"");
  it.todo("[awaits WP5] Decisions & links: before any scan, Slack unreachable, and \"Some channels couldn't be read\"");
  it.todo("[awaits WP5] Decision detail, changed reading: the notices, earlier-reading headers and \"Set status for the new reading\" options");
  it.todo("[awaits WP5] Linked PR row and Link queue item: the headline, earlier-state chips and stacked warnings in DR4-1 order");
  it.todo("[awaits WP5] Review queue: \"Nothing needs review.\" and per-state counts");
  it.todo("[awaits WP5] Evidence panel: \"Evidence unavailable\", the disabled reason, \"Deleted in Slack\" and \"Changed since analysis: check it again before confirming.\"");
});

describe("\u00a714.44 golden half", () => {
  it.todo("[awaits WP5] a changed decision shows the same state on the Status cell, the discussion row, the link headline and the queue item");
});
