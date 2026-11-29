# TODOs

## Apply the round-3 eng-review corrections to `revised-design.md` and RA v1.4 (before WP0)

- **What:** Edit `docs/architecture/revised-design.md` (§1, §3 diagram and dependency rule, §4 schema, §5, §6, §8, §9, §10, §12 invariants, §13.3, §14, §19, §20, §21, plus a round-3 table) and `docs/requirements-analysis.md` (v1.4: UD-18…UD-23; SM-1, SM-2, SM-5; FR-IE-10, FR-SRC-01, FR-EV-06, NFR-TR-04; §12 S-1 and S-5; §13), exactly as the round-3 ledger's accepted scopes state.
- **Why:** The 12 round-3 decisions and about 25 factual corrections live only in the review record. Until they're applied, the design, RA and the record disagree, and build lanes would rebuild the bugs.
- **Pros:** One consistent source of truth before WP0 freezes contracts.
- **Cons:** About 40 mechanical edits across two documents, plus one careful re-read (human: ~3h / CC: ~30min).
- **Context:**
  - Record: `docs/architecture/plan-review-2026-11-28.md`, section "Eng review round 3" and "Decision ledger (round 3)" (V1–V12, TODO-R3).
  - Order: the ledger's accepted scopes (V1–V12), then factual corrections V-12…V-27, then the Codex corrections table (OV-1, 2, 4, 5a/b, 6 guard, 7, 8, 10).
  - Also apply design round 3 (same record, "Design review round 3": decisions D6–D13, the Pass 2 state table, `FilterChips`, and the mockup-override list) to §13.1–13.3.
  - Test additions: the "Required proof added to §14" table in Section 3, and `~/.gstack/projects/Final_Project/karthikeyank-unknown-eng-review-test-plan-20261128-234634.md`.
  - Decided by the owner on 2026-11-28 (round-3 D13 = A).
- **Depends on:** nothing. **Blocks:** WP0 (contracts freeze).

## Refine the design system with `/design-consultation` (after the ASN-04 demo)

- **What:** Replace the minimal token set in `docs/architecture/revised-design.md` §13.2 (IBM Plex, the CSS-variable palette, spacing, radius, the chip and button components) with a full `DESIGN.md`. That means a researched type pairing, palette, component previews, and art direction for empty states.
- **Why:** The minimal tokens keep the parallel build consistent but are deliberately plain. A refined system helps the user study, the paper's figures and the final demo.
- **Pros:** A stronger visual identity, and one `DESIGN.md` that future agents read before touching the UI.
- **Cons:** About an hour of design work, plus restyling screens that are already built.
- **Context:**
  - Tokens: `docs/architecture/revised-design.md` §13.2.
  - Design decisions D1–D11: §13.1.
  - Approved mockups: `docs/architecture/mockups/`.
  - Full review record: `docs/architecture/plan-review-2026-11-28.md`.
  - Decided by the owner on 2026-11-28 (design review D13).
- **Depends on:** Increment 1 being built and demoed.
