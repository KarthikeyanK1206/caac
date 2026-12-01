// End-to-end command checks that need WP2's real rules/ bodies (availability, isMaterialChange,
// decisionFlags, linkFlags). Every other command test replaces them with the doubles in
// rules-doubles.ts; these run unmocked once WP2 merges.
import { describe, it } from 'vitest';

describe('commands with the real rules/ functions', () => {
  it.todo('[awaits WP2] Confirm, Reject and Set status refuse after a failed fetch and past the TTL, and a deleted subject no longer blocks (real availability(); W2, OV4-14, X9)');
  it.todo('[awaits WP2] a typo-only re-read keeps one decision version and shows "Changed since analysis"; a contradicting reply creates a pending version (real isMaterialChange() and decisionFlags(); R2-1, V3)');
  it.todo('[awaits WP2] a reaffirm of Unresolved, Not a decision and Superseded clears "Changed since analysis"; undo brings it back (real decisionFlags(); UD-28, K-6)');
  it.todo('[awaits WP2] a rejected link resurfaces only once the new head is judged as a match, and a material version flags a decided link (real linkFlags(); X2, OV6-5, V5)');
});
