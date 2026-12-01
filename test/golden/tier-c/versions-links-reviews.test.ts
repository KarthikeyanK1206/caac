// Golden tests, tier C (plan §13.3): versions, links, reviews and the queue. Each needs WP5's pipeline through the golden harness
// (test/golden/harness), so each is a todo until WP5 tier 5.C turns it green. Row numbers are design §14's
// "Required proof" rows as numbered in plan Appendix A.
import { describe, it } from 'vitest';

describe("Decisions, links, assessments and the queue", () => {
  it.todo("[awaits WP5] §14.2: a re-read after a new reply keeps DEC-n and the human status, with no duplicate decision");
  it.todo("[awaits WP5] §14.7: a typo commit doesn't re-queue; a contract change shows \"Updated since your review\"");
  it.todo("[awaits WP5] §14.10: an edited cited message shows \"Changed since analysis\"");
  it.todo("[awaits WP5] §14.17: an idle PR is re-checked after a component edit");
  it.todo("[awaits WP5] §14.29 (R2-1): version A confirmed, contradictory B arrives: A keeps its verifier; B is confirmed only by a new action; a typo edit keeps Confirmed with \"Changed since analysis\"; undo skips system version events");
  it.todo("[awaits WP5] §14.35: one item of each type, two personas: per-state counts with per-type breakdown and destinations; a shared resolution updates both queues");
  it.todo("[awaits WP5] §14.39: a later Slack agreement gives exactly one link and no extra impact call; a scan-created version is still judged; pairs beyond the cap rotate");
  it.todo("[awaits WP5] §14.40: the shared link score, rationale and status don't depend on the task; S-1 is High from E + O; E with S = unrelated is High with \"signals disagree\"");
  it.todo("[awaits WP5] §14.41: changing a verified mapping's receiver needs re-verification and shows \"Dependency not verified\"; verifying re-queues nothing");
  it.todo("[awaits WP5] §14.42: a link rejected on A re-queues with material B; the rejection stays in history; a non-material re-confirm keeps links current");
  it.todo("[awaits WP5] §14.43: a rules, prompt or model change re-checks an idle PR outside the window; only the rules change re-queues reviews");
  it.todo("[awaits WP5] §14.48: an outdated mapping shows \"Dependency not verified\"; verifying after the assessment clears it with no re-analysis");
  it.todo("[awaits WP5] §14.49: undoing a re-confirm brings \"Changed since analysis\" back; an edit plus a material re-read shows only \"Changed since confirmed — needs review\"");
  it.todo("[awaits WP5] §14.51: \"Decision changed since confirmed: check this link\" and \"Rejected for the earlier reading\"");
  it.todo("[awaits WP5] §14.53: with judging cap 1 an unrelated pair is judged once per version and the match behind it next run; not_suggested rows never show");
  it.todo("[awaits WP5] §14.54: Resolved counts include a link confirmed on the current version and a decision with a current status, for both personas");
  it.todo("[awaits WP5] §14.55: a prompt-version bump regenerates an idle PR's explanation while its review stays resolved");
  it.todo("[awaits WP5] §14.66: after cache expiry an unrelated reply leaves \"Changed since analysis\" off; an edit to a cited message turns it on");
  it.todo("[awaits WP5] §14.67: Unresolved then material B shows \"Marked unresolved by <name>\" and \"Changed since reviewed\", never \"Confirmed\"");
  it.todo("[awaits WP5] §14.68: a link confirmed on A, material B, cap 1: judged once into ai_* with judged_at; state stays confirmed");
  it.todo("[awaits WP5] §14.69: a not_suggested pair whose PR body gains DEC-n is suggested at High");
  it.todo("[awaits WP5] §14.71: a non-material re-confirm keeps the link Resolved for both personas and the counts unchanged");
  it.todo("[awaits WP5] §14.73: invalid output twice gives a failed assessment; Retry calls explain_impact again and succeeds");
  it.todo("[awaits WP5] §14.77 (X2): a link rejected at H1, pushed to H2 and matched again shows \"⚠ PR changed since this link was rejected\" and stays rejected");
  it.todo("[awaits WP5] §14.78: after a reject with a positive judgment, an evidence-only refresh at H2 doesn't resurface it until H2 is judged");
  it.todo("[awaits WP5] §14.81: \"New since reviewed\" on an Unresolved decision vs \"New since confirmed\" on a Confirmed one");
  it.todo("[awaits WP5] §14.82: \"Not a decision\" then material B offers Confirmed, Unresolved and Not a decision; A keeps its history");
  it.todo("[awaits WP5] §14.84 (golden half): a saved card from task A after task B moved the item gets CHANGED and reloads with B");
  it.todo("[awaits WP5] §14.86 (golden half): \"Closed · not merged\" and \"Merged into <branch> · not main\" with Potentially breaking and a neutral classification");
  it.todo("[awaits WP5] §14.89 (UD-28): reaffirming Unresolved, Not a decision or Superseded after an edit clears \"Changed since analysis\"; a stale observationId keeps the flag");
  it.todo("[awaits WP5] §14.90 (UD-29): a Suggested link re-judged unrelated leaves the queue as not_suggested and can resurface; failed or skipped judgments leave it Suggested");
});
