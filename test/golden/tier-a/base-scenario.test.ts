// Golden tests, tier A (plan §13.3): base scenario and variants. Each needs WP5's pipeline through the golden harness
// (test/golden/harness), so each is a todo until WP5 tier 5.A turns it green. Row numbers are design §14's
// "Required proof" rows as numbered in plan Appendix A.
import { describe, it } from 'vitest';

describe("S-1 (RA \u00a712)", () => {
  it.todo("[awaits WP5] S-1: task #1 shows PR-A at High relevance, Potentially breaking, \"May affect · PR open/draft\", citing the profile.user_name line of ProfileSettings.tsx");
  it.todo("[awaits WP5] S-1: DEC-1 shows \"Confirmed (verified by Priya)\"; the PR-A link is High from E + O with the citation shown on the card as corroboration (UD-18); next actions are shown");
});

describe("S-2", () => {
  it.todo("[awaits WP5] S-2: T2 is \"AI-inferred: Unresolved, not verified\" and never shown as decided; the PR-B link reads \"Possible match — not verified\"; PR-B is Non-breaking");
});

describe("S-3", () => {
  it.todo("[awaits WP5] S-3: PR-C × NotificationPreferences shows \"Evidence unavailable\" with Retry and \"Dependency not verified\"; the item stays unresolved; T3 (#product-internal) is never fetched");
});

describe("S-4", () => {
  it.todo("[awaits WP5] S-4: PR-D, PR-E, PR-F and the T4 threads are excluded from tasks #1 and #2 and listed under All updates");
  it.todo("[awaits WP5] §14.11: a catch-up makes zero LLM requests for the T4 off-topic threads");
});

describe("Variants", () => {
  it.todo("[awaits WP5] §14.5: variant 5a renders T2 as \"AI-inferred: Agreed, not verified\" citing Sam's reply; the output passed validation; no fixture path sets human_status");
  it.todo("[awaits WP5] §14.22: variant 5b shows exactly one (wrong) link for T5's decision, to PR-G; without the variant there is none (needs the UD-30 fixtures first)");
  it.todo("[awaits WP5] variants change nothing else: S-1…S-4 cards are identical under none, 5a and 5b");
});

describe("Baseline coherence and time", () => {
  it.todo("[awaits WP5] A-7: after reset and the first catch-up, T1 is still DEC-1, Confirmed by Priya on version 1, with no \"Changed since …\" flag and no new version");
  it.todo("[awaits WP5] E-9: with the reset clock 30 days later, the same cards, labels and links");
});

describe("Scan and architecture", () => {
  it.todo("[awaits WP5] §14.1: Scan discussions extracts S-1 and S-2 (T4 gives nothing); a second scan makes 0 LLM calls");
  it.todo("[awaits WP5] §14.30 (golden half): first catch-up, warm catch-up, scan, budget refusal and interruption use only queries/ and the named commands");
  it.todo("[awaits WP5] §14.38 (golden half): the offline F1–F5 scenario passes with the canary overlay (assertions in test/arch/canary.test.ts)");
});
