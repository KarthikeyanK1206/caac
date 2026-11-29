# CAAC: Revised Architecture

| | |
|---|---|
| Status | **Approved for review**, 2026-11-28. Supersedes `proposal-claude.md` (PC) and `proposal-codex.md` (PX) as the design to implement. Implementation and deployment start only after the owner explicitly approves them. Revised the same day after Codex's round-2 adversarial review: 17 findings (1 P0, 13 P1, 3 P2), all accepted (§21). |
| Date | 2026-11-28 |
| Inputs | `Requirements/ASN - 01/02/03.pdf` (A1–A3, incl. mockups); `docs/requirements-analysis.md` (RA, v1.3, amended by UD-8…UD-17); `docs/architecture/proposal-claude.md`; `docs/architecture/proposal-codex.md` |
| Review record | `docs/architecture/plan-review-2026-11-28.md`: every finding with file:line receipts, decisions D1–D21 with the owner's answers, the outside-voice verification and the review report |
| Approved mockups | `docs/architecture/mockups/catchup-A.png`, `decisions-links-A.png`, `review-queue-A-2.png`. Where §13.1 differs from an image, the text wins. |
| Design review | Completed 2026-11-28 (design completeness 1/10 → 8/10); decisions in §13.1–13.3 |
| Precedence | RA (as amended) is the requirements source of truth. This document overrides PC and PX wherever they differ. PC sections cited as "unchanged" remain normative. |

---

## 1. Decisions at a glance

| Area | Design | Decision |
|---|---|---|
| Topology | One Node.js (TypeScript) process serves the React/Vite SPA and the JSON API from one HTTPS origin. SQLite (WAL, better-sqlite3) sits on a persistent volume. Exactly one instance, plus a laptop fallback in fixture mode. | PC + PX (both) |
| Intelligence | Rules first. The LLM has three jobs: `extract_decisions` (at most one per thread), `explain_impact` and `judge_link`; `extract_changes` stays a Should. OpenAI Structured Outputs, no model tools, no embeddings. | PC I-2; D8 |
| Writers | The command services are the **only writer** of every table. The pipeline calls `submitSuggestions(actor='system', epoch, batch)`, one transaction per completed card. Publication is **compare-and-swap**: shared facts change only if the subject's current source observation, the mapping version and the epoch still match what the run analyzed. The pipeline reads through a read-only `queries/` interface and named lifecycle commands. | D5; R2-3, R2-4 |
| Triggers | User-initiated only: a catch-up (per task), "Scan discussions" (team-side, extraction only) and retry/explain. Runs live in process and are **polled**. No scheduler, cron or webhooks. | D7, D9; OVC8 |
| Window | A catch-up covers `window_start → now`. `last_catchup_at` advances **only on an automatic, fully covered Ready run**; the window kind is captured when the run starts. The first-run `window_start` is persisted, even when the first run is a custom range, and custom ranges never move the cursor. Every run shows its Slack coverage bound, and the latest run's card list is saved. | D13; OVC6; R2-7, R2-8 |
| Undo | Undo reverts the latest action on an entity and can be repeated. If someone else's action is the latest, it is shown first and must be undone explicitly. | D10 |
| Re-review | An assessment's identity is (PR, component, fact key). It goes **Outdated** (and its reviews re-queue) only when the fact key changes. Classification and the PR-state label are derived at read time. Idle PRs are re-checked when component blobs or the mapping change. | D14; OVC3, OVC4 |
| Decisions | Key: (channel, thread root ts), one decision per thread. **A human status binds to an immutable decision version** (summary + evidence IDs + digests). When a re-read produces a materially different conclusion, it becomes a new pending version, shown as "Changed since confirmed: needs review". The earlier verifier is never shown on it, and confirmed links stay bound to the version that was confirmed. The AI never deletes human state. | D8; R2-1 |
| Citations | A field-use citation requires a **read access** (`.f`, `?.f`, `['f']`, destructuring) **on a receiver listed in the mapping's response identifiers**. Anything else gives "Impact uncertain" with the read shown. | C4; D20 |
| Contract diff | Compare the contract at the PR's **recorded base and head commits** (from the PR object), cross-checked against GitHub's preserved PR patch. Never recompute against the current target branch: after a merge that gives an empty diff (verified in a test repo). A changed element counts only if it appears in the PR's own patch. **External `$ref`s are never resolved.** | OVC7; R2-2, R2-5 |
| Slack discovery | Re-fetch replies on every known decision thread, and scan a lookback for older roots whose `latest_reply` falls in the window. In catch-up, only prefiltered threads reach the LLM. | C3; C6 |
| Evidence | Fetched per Slack thread and per PR, with a TTL cache. A SHA-256 digest of each cited message, hunk or line range is stored; a mismatch shows "Changed since analysis". **In-app excerpts are the primary view.** Confirm uses the last-known availability and never makes a source call. | C5; C7; C9 |
| Reset | Each item DTO carries the epoch it was rendered under, and every mutation echoes it; a stale epoch gets 409 RESET. The session cookie also carries the epoch. | C2; OVC2 |
| Study 5a / 5b | 5a: "AI-inferred: Agreed, not verified" (the AI vocabulary never contains "confirmed"); the S-2 thread has a second-author reply that is not agreement. 5b: a separately seeded decision/PR pair with no explicit reference, so the wrong link is its only suggestion. | D11; D18; OVC1 |
| Credentials | GitHub: fine-grained PAT, read-only, single repo, hard expiry. Slack: read-only bot token with a documented revocation date. | D12 |
| Consistency helpers | Server-sent `allowedActions[]`; one `requestKey()` for the LLM cache, fixtures and variants; CI on every PR. | C10; C11; C8 |
| Delivery | **Increment 1:** the full F1–F5 product in fixture mode, deployed, plus a 15-minute live Slack smoke test (E-1) before the Slack port contract freezes. **Increment 2:** live adapters and E-3/E-4/E-5. **Record mode is dropped:** fixtures are hand-written only. | D6; D19; R2-13 |

---

## 2. Delivery plan

```
Increment 1 (fixture mode end to end, deployed)
  WP0 contracts ─┬─ E-6 host check (deploy hello-world: volume survives redeploy, cookie OK in Safari)
                 ├─ E-1 live Slack smoke: real #backend-api root + reply + reaction + permalink with the
                 │   read-only bot token  ──►  Slack port contract freezes only after this passes
                 ▼
  parallel lanes: WP1 sources (fixture adapters first) · WP2 rules · WP3 LLM gateway + fixture replay
                  · WP4 commands/store/audit/undo/reset · WP6 client · WP7 hand-written fixtures,
                  golden suite and CI
                 ▼
  WP5 pipeline + http  ──►  deploy Increment 1 (fixture mode)

Increment 2 (live data)
  live GitHub/Slack adapters · E-3 latency/cost · E-4 decision extraction accuracy + injection
  · E-5 explanation grounding · judge_link eval   (no record mode: fixtures stay hand-written, R2-13)
```

- **The merge gate is the golden scenario suite on hand-written fixtures**, run by CI on every PR (C8). Fixtures are written by hand and never recorded from live sources (R2-13). That keeps real Slack content out of the repo (NFR-PR-03) and also removes PC's circular merge gate.
- Creating the demo-target repo and pushing CI both count as GitHub publishing and need owner approval (CON-05).

---

## 3. Topology and components

```
Browser: React SPA (untrusted)
   │ HTTPS, same origin, JSON; signed httpOnly cookie {persona, admin?, epoch}; DTOs carry epoch
   ▼
┌─────────────────────────── Node.js process (exactly 1 instance) ───────────────────────────┐
│ http/      routes · zod validation · session + epoch · rate limits · admin guard · run reads │
│   ├──► commands/  ONLY WRITER: human commands + submitSuggestions(system)                    │
│   │      version check · epoch fence · AI-never-overwrites-human · CAS on observations  ·     │
│   │      audit row in same tx · undo-latest · allowedActions from SM tables                   │
│   │        ▼                                                                                   │
│   │      store/   SQLite repositories · migrations · baseline seed / reset                     │
│   └──► pipeline/  in-memory run registry: catchup(task) · scan(window) · explain(pr, component) │
│          │        stages · snapshot for polling · newest run wins per persona × task           │
│          ├──► rules/    PURE: relevance · contract diff (PR commits) · citations (read access   │
│          │              on mapped receivers) · classification · link confidence · SM-1…6 tables │
│          │              · validators · thread prefilter · fact key                              │
│          ├──► llm/      gateway: requestKey · redaction · pseudonyms · spend reservation ·      │
│          │              strict schemas · citation check · retry once · live | fixture(+5a/5b)   │
│          └──► sources/  READ-ONLY ports GitHub · Slack · Clock; live | fixture; whitelist and   │
│                         window guards; TTL cache per thread/PR; digests; URL builders           │
└───────────────────────────────────────────────────────────────────────────────────────────────┘
 sources ─► GitHub REST (demo-target repo)   sources ─► Slack Web API (sandbox)   llm ─► OpenAI
```

**Dependency rule** (enforced by lint, e.g. `no-restricted-imports`):

```
http     → commands, pipeline
pipeline → rules, llm, sources, queries,
           commands (named only: beginRun, submitSuggestions, finishRun)
llm      → commands (named only: reserveSpend, settleSpend)
commands → store, rules (SM tables)
queries  → store (read-only: task context, mappings, cursor, prior assessments,
           known decisions and their versions, known relevant PRs, last-run view)
rules    → nothing internal
store    importable only by commands and queries
(the module graph must be acyclic; checked by the lint rule — R2-4)
openai   SDK importable only by llm
```

| Module | Owns | Must never |
|---|---|---|
| `client/` (React + Vite) | View state; renders server-supplied labels and `allowedActions` | Hold secrets; render HTML/markdown from model or Slack text; preselect a review option; re-encode state machines |
| `server/http` | Routing, validation, session, rate limits, run-snapshot reads, error envelope | Contain business rules |
| `server/commands` | Every write; transactions; audit; epoch and version checks; undo | Call external SDKs |
| `server/pipeline` | Run lifecycle in memory; stage progress; card assembly | Write the DB directly; persist raw content |
| `server/rules` | Pure functions and thresholds (`config/rules.json`) | Perform I/O |
| `server/llm` | Prompts and versions, redaction, spend ledger, validation, fixture replay and planted variants | Be bypassed; log prompt content |
| `server/sources` | Read-only adapters, guards, cache, digests, URL builders, clock | Expose any write method |
| `server/queries` | Read-only projections: task context, mappings, cursor, prior assessments, decision versions, known relevant PRs, the last-run view, and the typed review queue (R2-4, R2-9) | Write anything; bypass persona/epoch scoping (R2-11) |
| `server/store` | Schema, migrations, repositories, seed and reset | Store message text, diffs or file contents |
| `shared/` | zod DTOs, enums, vocabulary (NFR-TR-03), LLM I/O schemas | — |
| `config/` | Roster, whitelists, repo, contract path, rules, limits | Contain secrets |
| `fixtures/` | Scenario sources, LLM outputs keyed by `requestKey`, variants 5a/5b, baselines | — |

**Trust boundaries** (unchanged from PC §4.2):
- **TB1** browser → server
- **TB2** server ← Slack/GitHub (content is untrusted)
- **TB3** server → OpenAI (minimized, redacted, pseudonymized)
- **TB4** facilitator (separate admin claim)

**Deployment** (unchanged from PC §4.3): a container on a host with a persistent volume, TLS, environment secrets and exactly one pinned instance, chosen by E-6. A fail-fast boot check confirms the volume marker. The laptop fallback runs the same image with `MODE=fixture`.

---

## 4. State ownership and schema (16 tables, all written only by `commands/`; read by `queries/`)

- **Settings:** WAL mode, `foreign_keys=ON`, `busy_timeout`.
- **Access:** hand-written SQL through better-sqlite3; numbered migrations.
- **Timestamps:** ISO-8601 UTC.
- **Optimistic concurrency:** every mutable row carries `version`.
- **Table classes:** each table is `app` (cleared by reset) or `ops` (kept across resets).

| Table | Class | Key / uniqueness | Main columns | Notes |
|---|---|---|---|---|
| `component` | app | `id` | name, `version`, `mapping_status`, `outdated_reason`, `verified_by/at`, **`verified_version`**, `removed_at` | Any edit bumps `version` (part of the fact key). **A material edit (path, endpoint, response identifier) clears verification in the same transaction**; verification counts only while `verified_version = version`. "Path missing at head" (positive evidence) is kept distinct from "could not inspect" (R2-16) |
| `component_path` | app | (component_id, path) | — | FR-DM-02 |
| `component_endpoint` | app | (component_id, method, path_template) | `response_identifiers_json` | FR-DM-01 + D20 (variable/hook names, written as part of the mapping) |
| `task_component` | app | (task_id, component_id) | — | `task_id` = GitHub issue number |
| `decision` | app | `id` = DEC-n; **UNIQUE(channel_id, root_ts)** | `current_version_id` (latest AI reading), `confirmed_version_id` (the version a human confirmed, if any), `human_status`, `human_by/at`, `superseded_by`, `version` | D8 + R2-1. The thread's identity; human state points at an exact version |
| `decision_version` | app | id; UNIQUE(decision_id, version_no) | `summary`, `ai_status`, `evidence_json` (per message: ID, role ∈ proposal/agreement/reaction/change, SHA-256 digest; never text — C5, NFR-PR-03), `source_observation_id`, `prompt_version`, `created_at`, `material_change_from` | **Immutable** (R2-1). A new version is created only when the proposition, status or evidence set materially changes. Human status, attribution and confirmed links refer to a version, never to "the decision" in general |
| `pr_link` | app | UNIQUE(decision_id, pr_number) | `state` (suggested, confirmed, rejected, stale), `origin`, **`decision_version_id`** (the proposition judged or confirmed), `confidence`, `signals_json` (**pair-wide signals only**: E, O, T, S), `rationale`, `observed_head_sha`, `rejected_at_head_sha`, `decided_by/at`, `version` | SM-2; rejection is kept until the PR head changes. A confirmed link stays bound to the confirmed decision version (R2-1). The task-specific citation signal C is shown on the card, not stored in the shared score (R2-15) |
| `source_observation` | app | id; UNIQUE(subject_kind, subject_id, observation_no) | `subject_kind` (slack_thread, pr), `subject_id`, `observation_no` (monotonic per subject, assigned when an observation is installed), `fingerprint` (digest of the normalized content, incl. edits and reactions; PR base/head SHAs), `observed_at` | R2-3. The **current** observation per subject is installed by compare-and-swap, so a late fetch cannot become current just by arriving last. Publication checks the observation it analyzed |
| `assessment` | app | **UNIQUE(pr_number, component_id, fact_key)** | `pr_head_sha` (display/citations), `mapping_version`, `status` (ready, failed, outdated), relevance, `pr_base_sha`, `changed_elements_json`, `citations_json` (**component commit SHA**, path, lines, blob SHA, digest), `source_observation_id`, explanation, `next_actions_json`, `prompt_version`, model | D14 + OVC4. Classification and the PR-state label are derived at read time from stored facts plus current PR state |
| `review_item` | app | UNIQUE(persona_id, pr_number, component_id) | `current_assessment_id`, `reviewed_assessment_id`, `state`, outcome, `snooze_until`, `evidence_status`, `updated_since_review`, `version` | Impacts only (FR-RV-10); `allowedActions` derived, not stored |
| `catchup_state` | app | (persona_id, task_id) | **`window_start`**, `last_catchup_at`, `last_run_id`, **`last_view_json`** (the latest displayed run's ordered card IDs and pinned assessment IDs, window, kind, coverage; IDs only) | D13 + OVC6 + R2-7/R2-8. The cursor moves only for an automatic, fully covered Ready run. `last_view_json` is written for every finished run (incl. empty and Partial) so the latest view can be rebuilt exactly after a restart |
| `audit_event` | app | autoincrement | at, actor, entity type/id, action, `before_json`, `after_json`, `undoes_event_id` | Drives undo-latest (D10) |
| `app_setting` | ops | key | mode, variant, `reset_epoch` | Mode or variant change implies reset |
| `llm_ledger` | ops | id | run_id, purpose, model, `max_input_tokens`, `max_output_tokens`, **`reserved_max_cost`**, `state` (reserved, settled, ambiguous), actual tokens, actual cost, latency, outcome | Spend cap (R2-12): each attempt, including the retry, reserves its **worst-case** cost before dispatch. An attempt dispatched but not settled (e.g. crash) stays charged at its reservation across restarts and resets until reconciled. NFR-CO-03 |
| `catchup_run` | ops | id | persona, task, kind (catchup, scan, explain), mode, variant, stage timings, status, coverage bound, totals | Source of "Updated <time>" (D13) |
| `study_event` | ops | id | session_id, persona_id, event, `subject_ids_json` | FR-EV-06 (Should); in-app evidence opens are logged (C7) |

Not stored: personas (config), tasks (GitHub issues, cached in memory), and any message, diff or file text (NFR-PR-03). Compared with PC: `catchup_result` was removed (D5); the latest run's card list now lives as IDs in `catchup_state.last_view_json` (R2-8). `decision_version` (R2-1) replaces `decision_evidence`, since evidence lives in exactly one place, the version. `source_observation` (R2-3) was added.

**Review queue projection (R2-9).** One typed queue over three item types:

| Type | Scope | Source | Actions (from `allowedActions`) | Destination |
|---|---|---|---|---|
| Impact | personal | `review_item` | Confirm, Not relevant, Remind later, Dismiss | its Catch-up card |
| Link | shared | `pr_link` in `suggested` | Confirm link, Reject | Decisions & links detail |
| Decision status | shared | `decision` whose current version is AI-inferred or "Changed since confirmed" | Set status | thread detail (also for decisions with no PR) |

- Counts are per type plus a total.
- Uncertain items come first.
- A shared action updates every persona's queue at once.
- The detail header (design D2) shows the PR chip only when a PR exists.

---

## 5. Runs (polled)

```
POST /api/catchups {taskId, since?} ─► 202 {runId}        client: GET /api/runs/:id every ~400 ms
run(persona, task, epoch, since = custom ?? catchup_state.window_start ?? persist(now − 14d))
 admission captures: window kind (automatic | custom), a fixed upper bound, and the mapping
 version; every fetched subject gets its source_observation id                         (R2-3, R2-7)
 1 Resolving task      components · paths · endpoints · response identifiers · mapping version
                       └ no mapping ─► "Limited task context" card + All-updates link ─► Partial
 2 Reading sources     ∥ GitHub: PRs updated ≥ since · tree@head · PRs with existing assessments for this
                         task's components whose blob SHAs or mapping version changed (OVC3)
                       ∥ Slack: history(oldest = since − lookback) → roots CREATED ≥ since (even with
                               no replies) or with latest_reply ≥ since                       (R2-6)
                               + replies for known decision threads (budgeted per run) and for
                               threads explicitly referenced by candidate PRs (allowlist only)   (C3)
                               lookback is the bounded NFR-PR-01 exception (UD-17)
                       └ source error / page cap ─► notice + evidence_unavailable ─► Partial; the
                         window is split into fixed slices with a saved continuation, so Retry
                         resumes where it stopped instead of re-reading the same prefix   (R2-6)
 3 Reading PR diffs    per candidate PR: PR object (base.sha, head.sha, merged, merge target) ·
                       GitHub's PR files patch · contract @ base.sha and @ head.sha        (R2-2)
                       └ base/head unrecoverable or patch missing ─► "Impact uncertain"
 4 Matching component  rules: contract diff · relevance · citations (read access on mapped receivers)
                       · fact key · mapping outdated? ─► submitSuggestions(system)
 5 Drafting impact     fact-key hit ─► reuse · miss ─► llm.explain_impact ─► validate
                       └ invalid ×2 ─► rule facts + "Impact uncertain" + Retry
 6 Checking decisions  prefilter threads (C6) ─► llm.extract_decisions (≤1 per thread) ─► signals E,O,C,T
                       + llm.judge_link ─► rules confidence ─► submitSuggestions(system)
                       + new or materially changed decision versions are also judged against the
                         task's already-known relevant PRs (bounded by config), independent of
                         impact re-analysis and of the cursor: a discussion after its PR links (R2-14)
 7 Done                Ready | Partial | Failed (Failed ─► the non-AI All-updates list)
                       automatic + fully covered + Ready ─► last_catchup_at = window_start = run start
                       (custom-range runs never move the cursor)                        (D13, R2-7)
                       every finished run (incl. empty, Partial) saves its ordered card IDs, window
                       and coverage to catchup_state.last_view_json                          (R2-8)
                       publication is compare-and-swap on the captured observations, mapping
                       version and epoch; a stale result is discarded, not merged           (R2-3)
                       every run records its Slack coverage bound: "threads started after <date>
                       plus known decision threads"                                            (OVC6)

Scan (D7, OVC8): POST /api/scans {since?} ─► Reading discussions (Slack only, same discovery as stage 2)
                 ─► Extracting decisions (whole whitelisted window, no prefilter, no link judging)
                 ─► Done (never moves any window)
Explain/retry:  POST /api/assessments/retry {prNumber, componentId} ─► stages 3–5 for one pair
```

- **Run snapshot:** `{runId, kind, stages[{name, label, status}], cards[], notices[], status, window, coverage}`. The first stage is visible within 1 s (NFR-PF-01). A reload resumes the same run, and the newest run per persona × task supersedes older ones.
- **Process restart:** `GET /api/runs/:id` returns 404, and the client shows "Catch-up interrupted: Retry". Committed work is reused.
- **Thread prefilter (C6):** in a catch-up, a thread is sent to `extract_decisions` only if a candidate PR references it (DEC-n or permalink), or it mentions a mapped endpoint path, a changed identifier or the component name. When no thread qualifies, the card shows "No linked discussion found in scanned threads" (never "no decision").

---

## 6. Rules

Thresholds live in `config/rules.json`. Except where amended below, the tables in **PC §4.5** (relevance signals and labels, impact classification, link signals E/O/C/T/S and confidence, link headline) are normative.

**Amendments:**
- **Contract diff (OVC7, corrected by R2-2 and R2-5).**
  - **Comparison points.** The GitHub adapter supplies the PR's own recorded `base.sha` and `head.sha` (an immutable pair for that PR revision), whether it merged, and its merge target. Diff the configured contract file for the mapped operation at `base.sha` vs `head.sha`.
  - **Why not the target branch.** Never recompute against the current target branch. After a normal merge, the PR head is its own merge base, so the diff comes back empty (reproduced in a test repo during the round-2 review).
  - **Squash and rebase merges.** Use the same recorded pair, cross-checked against GitHub's preserved PR files patch. An element counts as changed only if it appears in that patch. If the pair can't be recovered or the patch is missing, the result is "Impact uncertain".
  - **Parsing.** Parse with `@apidevtools/swagger-parser` with **external resolution disabled** (`resolve.external: false`; confirm the option name against the installed version). Internal `#/...` fragments only. An external or unsupported `$ref` makes the result "incomplete evidence" with zero file or network reads (R2-5).
  - **Renames.** A removal plus an addition is reported as "removed X, added Y (possible rename)" unless the evidence supports a rename.
- **Citations (C4 + D20).** For each changed field, search the component files at head for a **read** (`<recv>.field`, `<recv>?.field`, `<recv>['field']`, or destructuring `{ field }` from `<recv>`). `<recv>` must be one of the mapping's response identifiers for that endpoint.
  - A read on another receiver, or a match only in a comment or string, gives "Impact uncertain" with the line shown.
  - Each citation stores the **component commit SHA** that was inspected (which may differ from the PR head), plus path, lines, blob SHA and a digest of the cited lines. The UI opens that commit and path (R2-2).
  - "No reference found" never means "no impact" (INV-09).
- **Classification at read time (OVC4).** The stored facts (verified changed elements and citations) plus the current PR state give: Breaking = cited **and** merged **into the default branch** (a merge into a release branch is not "Affects main"); Potentially breaking = cited and open/draft, or uncited ("Impact uncertain"); Non-breaking = additive-only (a positive rule); Unknown = no verifiable change. PR-state labels: "May affect · PR open/draft" or "Affects main · merged".
- **Fact key (D14).** `sha256(contractDiffDigest(mapped op, prBase→prHead) ‖ hunkDigest(rule-used hunks) ‖ componentBlobSHAs ‖ mappingVersion ‖ rulesVersion)`. The prompt version and model are *not* in the fact key; changing them regenerates the explanation without re-opening reviews.
- **Prefilter.** As in §5.
- **Shared link confidence (R2-15).** The shared score on `pr_link` is computed only from **pair-wide** signals: E (explicit reference), O (endpoint/field overlap between the decision and the PR), T (timing) and S (semantic agreement). Signal C (a field citation in a particular component) is **task-specific**: it appears on that task's card as corroboration, and never changes the shared score or rationale. Opening a different task therefore can't change the team's link rationale. This adjusts PC §4.5's confidence table:
  - High = E; or O + S + T.
  - Medium = O + S; or S + T; or E with S = unrelated (flagged "signals disagree").
  - Low = O alone or S alone.
- **Mapping verification (R2-16).** Citations and relevance treat a mapping as verified only while `verified_version = version`. Otherwise they carry "Dependency not verified".

---

## 7. LLM tasks

Rules shared by all tasks (unchanged from **PC §4.6**):
- strict Structured Outputs schemas defined in `shared/`;
- no model tools;
- the system prompt frames data blocks as untrusted;
- data is a JSON block whose items carry IDs;
- Slack authors are pseudonymized per thread;
- the gateway redacts secrets (tested with planted secrets);
- validation failure → one retry with the errors appended → uncertainty labels.

| Task | Change vs PC §4.6 |
|---|---|
| `extract_decisions` | Returns **at most one** candidate per thread (D8). Status vocabulary is `{proposal, unresolved, likely_agreed, not_a_decision}`, never "confirmed" (INV-02, D11). `likely_agreed` requires an agreement message from an author other than the proposer; otherwise it is downgraded to `unresolved`. |
| `explain_impact` | Input carries only rule-verified facts. Output: explanation of at most 3 sentences; `next_actions ∈ {update_api_mapping, check_response_fields, run_integration_check, review_pr}`, rendered as **advisory text** (FR-IE-04; see pending design finding P-1). |
| `judge_link` | Unchanged; now covered by an eval (S-1 implements, S-2 related, the 5b pair unrelated). |
| `extract_changes` | Should; used only when no contract change is found. |

**`requestKey(task, inputs)` (C11)** defines request identity for the live cache, fixture lookup and planted-error variants. Fixture files are named by it, and a helper script computes keys for hand-written fixtures.

**Planted variants (fixture LLM adapter only; INV-11):**
- **5a** overrides `extract_decisions` for S-2 to `likely_agreed`, citing the second author's non-agreeing reply.
- **5b** overrides `judge_link` for the extra seeded pair to `implements` a wrong PR.

Both variants must pass validation and render identically to real suggestions; golden tests prove it.

---

## 8. API (deltas vs PC §4.9; all other PC routes unchanged)

- **Same origin, JSON.** Every request and response is a zod schema. Mutations carry `expectedVersion` **and** `epoch`.
- **Error envelope:** `{ error: { code, message, current? } }`. The codes are PC's plus `RESET`.

| Method and path | Purpose |
|---|---|
| `POST /api/catchups {taskId, since?}` → `202 {runId}` | Start a catch-up run (replaces the NDJSON stream) |
| `POST /api/scans {since?}` → `202 {runId}` | "Scan discussions" (D7) |
| `GET /api/runs/:id` | Run snapshot for polling |
| `POST /api/assessments/retry {prNumber, componentId}` → `202 {runId}` | Explain/retry one pair |
| `GET /api/evidence/:ref` | `{excerpt, availability, digestStatus: same \| changed \| unavailable, openOriginal: {url, needsAccess: true}}` (C5, C7) |
| `POST /api/evidence/retry {itemRef}` | Re-fetch evidence; never runs inference |
| `POST /api/entities/:type/:id/undo {expectedVersion, epoch}` | Undo-latest (D10); `409 CONFLICT` shows another person's later action |
| every item DTO | carries `allowedActions[]` (C10) and the `epoch` it was rendered under (OVC2) |
| any mutation with a stale epoch | `409 RESET` → client returns to persona selection (C2) |
| **object authorization (R2-11)** | The persona always comes from the session, never from the request. Personal objects (review items, personal history, runs, the last-run view, undo of personal actions) are scoped to the session persona and the current epoch. Another persona's object returns `404`, with no audit row written. A task is authorized against the persona's assignments. Evidence refs resolve only through authorized app records and allowlisted sources. Shared objects (decisions, links, mappings) are team-visible, and their actions are attributed to the session persona. The study persona lock (design D10) is enforced on the server for new sessions as well as open tabs. |
| `GET /api/review-queue` | The typed projection from §4 (impacts, links, decision statuses), with per-type counts (R2-9) |
| `POST /api/decisions/:id/status {versionId, status, expectedVersion, epoch}` | Sets the human status **on that exact decision version**. If the current version has materially changed since the user loaded it, the response is `409 CHANGED` (R2-1) |

---

## 9. Concurrency, consistency and reset

1. **One instance, one writer module.** Each command is one transaction: mutation + audit row (+ review re-queue when needed).
2. **Optimistic concurrency** on every mutable row via `version`. A conflict returns 409 with the current state.
3. **AI never overwrites human state** (INV-03). AI upserts touch only `ai_*` columns, and only rows still in `suggested` state.
4. **Compare-and-swap publication (R2-3; replaces OVC5).** Timestamps and SHAs can't order competing writes: editing a message or removing a reaction keeps its timestamp, and SHAs have no order.
   - Each fetched subject (Slack thread, PR) is installed as a `source_observation` with a per-subject `observation_no` and content fingerprint. Installation is itself compare-and-swap, so a late fetch can't become current just by arriving last.
   - `submitSuggestions` changes shared facts or a current-review pointer only if, inside its transaction, the subject's current observation, the mapping version and the epoch all equal what the run analyzed. Otherwise the result is discarded and the item is marked for re-analysis on the next run.
   - The same check covers two personas running at once and a scan overlapping a catch-up.
5. **Reset fencing (C2 + OVC2).** Reset increments `reset_epoch`, aborts in-flight runs, clears the raw cache, deletes the `app` tables and loads the baseline for the chosen mode/variant, in one transaction. Every mutation (run or human) checks the epoch it echoes.
6. **Undo-latest (D10).** It restores the before-snapshot of the latest non-undone event on an entity, as a new version. Derived state is recomputed, never undone (PC §4.10-8).
7. **Lazy time transitions.** Due snoozes flip to Needs review when read. "Tomorrow" means 09:00 in the persona's browser time zone, sent with the request.
8. **Spend cap (R2-12).**
   - Every LLM attempt has bounded input and `max_output_tokens`.
   - Before dispatch, `reserveSpend` atomically checks that settled spend plus all outstanding reservations plus this attempt's **worst-case** cost (max tokens × price, the retry being a separate attempt) stays within the daily cap. If it doesn't, the attempt is refused with zero provider calls.
   - `settleSpend` replaces the reservation with the actual usage.
   - An attempt dispatched but never settled (crash, timeout) stays charged at its reservation, across restarts and resets, until reconciled.

   The OpenAI project budget remains the second control.
9. **Review eligibility by type and evidence (R2-10).**
   - **While evidence is unavailable,** only Retry evidence and Remind later are enabled (owner decision). Confirm, Not relevant and Dismiss are disabled with the reason "Evidence unavailable", so nothing is resolved without evidence (FR-RV-06).
   - **A changed Slack message** cited by a decision creates a new decision version and re-queues the **decision**. It does not re-queue an impact unless the impact's fact key changed (INV-23).
   - **Commands re-check eligibility.** Confirm and Undo re-check, inside the command, the reviewed version and the last bounded availability observation, and still make zero source calls (C9).
10. **Concurrency limits** (config): LLM 4, GitHub 6, Slack 3.

---

## 10. Failure handling

Unchanged from PC §4.11, plus these rows:

| Failure | What the user sees | Recovery |
|---|---|---|
| Slack 429/timeout during a catch-up or scan | Partial; "Evidence unavailable" on affected items; the window does not advance | Retry evidence or refresh; nothing from that period is skipped |
| History pages exceed the per-run cap | Partial, with the coverage bound shown | Retry resumes from the saved slice continuation and eventually covers the window (R2-6) |
| PR merged before CAAC first saw it; base/head can't be recovered | "Impact uncertain" + PR link | Nothing silently becomes "no change" (R2-2) |
| Contract contains an external `$ref` | "Incomplete evidence"; zero file/network reads | Inline the referenced schema in the demo contract (R2-5) |
| Late result after a newer observation | Discarded, never shown | Re-analyzed on the next run (R2-3) |
| Process restart mid-run | "Catch-up interrupted: Retry" (`GET /runs/:id` → 404) | Re-run; committed results are reused |
| Message edited after verification | "Changed since analysis"; item back to Needs review | Re-verify |
| Stale tab after a facilitator reset | 409 RESET → persona picker | Re-pick persona |
| Prefilter finds no related thread | "No linked discussion found in scanned threads" | Run "Scan discussions" |
| Contract file unparsable | Unknown + "Impact uncertain" + PR link | Fix the demo contract |

**Critical gaps** (no test, no handling, and silent): none remain after the approved fixes.

---

## 11. Security

Unchanged from **PC §4.12**:
- access and admin codes with attempt limits and constant-time comparison;
- signed httpOnly/Secure/SameSite=Lax cookie;
- Origin and JSON checks on mutations, and HSTS;
- React escaping, with no raw HTML or markdown;
- links built on the server from IDs, for allowlisted hosts only;
- prompt-injection framing;
- secret redaction;
- secrets only in the environment, with a gitleaks scan before publishing;
- logs carry IDs and counts only.

Changes:
- **Credentials (D12):** a GitHub fine-grained PAT (read-only, one repo, hard expiry) and a read-only Slack bot token with no rotation. The README records the date the Slack app will be uninstalled (revocation).
- **Access attempts:** keep a global limit, and set the per-IP limit high enough for study participants on a shared campus NAT.

---

## 12. Invariants

PC INV-01…20 are carried, with these changes and additions:

| ID | Invariant | Enforced by | Verified by |
|---|---|---|---|
| INV-09 (amended) | A citation requires a read access on a mapped response identifier; absence or a mere mention never means "no impact" | rules/citations | unit tests |
| INV-12 (amended) | Only `commands/` writes `app` tables. `store/` is importable only by `commands/` (writes) and `queries/` (read-only, R2-4) | lint dependency rule | architecture test |
| INV-17 (amended) | Every mutation (run or human) checks the reset epoch it echoes | commands | API + golden tests |
| INV-21 | Decision identity = (channel, root_ts); AI never deletes human state | schema + commands | golden re-run test |
| INV-22 | `last_catchup_at` advances only on Ready | commands | golden (Partial keeps window) |
| INV-23 | Reviews re-queue only on a fact-key change | rules/factKey + commands | golden (typo commit, contract change) |
| INV-24 | In a catch-up, only prefiltered threads reach the LLM | rules/prefilter | golden (S-4 thread → 0 LLM requests) |
| INV-25 | One `requestKey()` for cache, fixtures and variants | llm | unit test |
| INV-26 | Confirm makes no source call | commands | API test |
| INV-27 (amended, R2-3) | Shared facts and review pointers change only by compare-and-swap against the exact source observation, mapping version and epoch analyzed | commands, `source_observation` | barrier tests: same-timestamp edit, reaction removal, force-push, mapping change, two personas, scan overlapping a catch-up |
| INV-28 (amended, R2-2) | Contract changes come from the PR's recorded base/head commits, cross-checked against its preserved patch, and never from the current target branch | sources/GitHub, rules/contractDiff | open, merge, squash, rebase, and release-branch merge cases all give the same attributable diff |
| INV-29 | A human status and attribution refer to one immutable decision version; a materially different reading never inherits them | schema + commands | version A confirmed, contradictory B arrives: A keeps its verifier; B is confirmed only after a new action |
| INV-30 | No file or network I/O happens outside `sources/`; contract parsing never resolves external refs | rules config + architecture test | instrumented resolvers record zero reads |
| INV-31 | Settled spend + outstanding reservations ≤ daily cap at all times | llm + commands | fake-provider race, max output, retry, restart after dispatch |
| INV-32 | Every personal read and write is scoped to the session persona and epoch | http + commands | cross-persona read, action and undo are denied, with no audit change |
| INV-33 | No raw source content is written outside the TTL cache (incl. `fixtures/`, which are hand-written only) | process + architecture test | off-script canary never appears in fixtures, DB or logs |

---

## 13. UI baseline

**Screens** (RA AMB-19):
- Enter (access code → persona)
- **Catch-up** (task picker, progress strip, freshness and coverage line, change cards with impact detail and the evidence panel)
- **Decisions & links** ("Scan discussions")
- **Review queue** (with Review history and Undo)
- Dependencies
- a hidden Facilitator panel

The navigation order follows the approved mockups: Catch-up, Decisions & links, Review queue, Dependencies.

**Approved mockups** (images are visual references; the text in this document wins on sizes and behavior):

| Screen | File | Direction |
|---|---|---|
| Catch-up | `mockups/catchup-A.png` | A single column of change cards. The top card expands into labelled rows: **Evidence** (contract diff excerpt, component line with the field highlighted) → **Why this matters** (with an "AI suggestion · not a verified fact" badge and a classification) → **Discussion** (decision status with attribution, link confidence and its signals) → **Next actions** → four equal-weight review buttons (Confirm, Not relevant, Remind later, Dismiss) and "No code is modified automatically". |
| Decisions & links | `mockups/decisions-links-A.png` | A table list plus a detail panel. Quoted Slack messages first, then "AI read this thread as …", then the Set-status segmented control with nothing selected, a "You weren't in this thread" warning, and Suggested links with Confirm link / Reject. |
| Review queue | `mockups/review-queue-A-2.png` | Counter tabs, a list, and a detail panel with Evidence (availability, Retry) first, then the AI suggestion, then actions with nothing preselected. Confirm is disabled with a reason when evidence is unavailable. Remind later offers 1 hour / Tomorrow 9:00. Review history / Undo last action. **Build a 60/40 list/detail split**; the image is roughly 45/55. |

**UI rules carried from the requirements:**
- Evidence appears before the recommendation, and no review option is preselected (NFR-TR-05).
- Every status is shown as an icon plus text from `shared/vocabulary`.
- Excerpts are shown in the app; "Open original" is secondary and labelled "needs access" (C7).
- Buttons come only from `allowedActions` (C10).

### 13.1 Design decisions (from `/plan-design-review`, 2026-11-28)

Design completeness went from 1/10 to 8/10 (every rated pass is now at 8 or above). **Where this text differs from a mockup image, the text wins.** The images were deliberately not regenerated (design D12).

| # | Decision | Applies to |
|---|---|---|
| D1 | **Next actions** are a plain advisory list: one short line per action with a link (e.g. "Check response fields → open diff"). No checkboxes, no saved state (FR-IE-04, FR-RV-08). | Catch-up card (overrides the mockup checkboxes) |
| D2 | The **Review queue detail panel starts with an item header**: type icon and label, title, PR-state chip, uncertainty label, plus a link to the full card in Catch-up. Evidence follows it. | Review queue |
| D3 | **Progressive cards:**<br>• a card renders as soon as its rule facts (evidence, classification, citations) are ready;<br>• the AI explanation shows "Drafting explanation…" until it arrives;<br>• cards insert in relevance order;<br>• **a card the user has expanded never moves**;<br>• the stage strip stays until Done. | Catch-up |
| D4 | Per-screen **state table** (§13.3). | All screens |
| D5 | **Confirm is never gated on opening the evidence.** It is enabled whenever evidence is available. While evidence is unavailable, only Retry evidence and Remind later are enabled (R2-10). The inline excerpt sits above the buttons. Expanding the full evidence is optional and logged as **"expanded full evidence"**. Use of the inline excerpt is recorded through think-aloud observation, and error detection is reported separately, so the study doesn't mistake "didn't expand" for "didn't check" (R2-17). | Catch-up, Review queue |
| D6 | **"You're caught up" closing state.** When every item for the task is resolved or snoozed, show "You're caught up on <task>" with the user's own counts (e.g. "3 reviewed: 2 confirmed, 1 not relevant · 1 reminder for tomorrow 9:00") and [Next task] [Review queue]. It shows only the user's own actions, never comparisons (NFR-SF-02), and has no celebration effects. | Catch-up |
| D7 | **Brand and icons:**<br>• the `</>` mark (from the Catch-up mockup) on every screen;<br>• Lucide icons, 20px outline, fixed per nav item: Catch-up = `history`, Decisions & links = `git-merge`, Review queue = `list-checks`, Dependencies = `network`. | All screens (overrides the differing mockup logos and icons) |
| D8 | **Design tokens** (§13.2). | All screens |
| D9 | **Accessibility Musts** (UD-15):<br>1. Keyboard-reachable core flow in a logical Tab order (task picker → cards → evidence → review buttons); arrow keys move through queue and decision lists; Enter/Space activate; Esc closes panels.<br>2. A visible focus ring: 2px `--accent` outline, 2px offset.<br>3. Landmarks: `nav`, `main`, and the detail panel as `complementary`.<br>4. A polite `aria-live` region announcing stage completion and arriving cards.<br>Full screen-reader testing stays a Should. | All screens |
| D10 | **Study persona lock** (UD-16). In study sessions, the facilitator's reset takes a persona, and the persona chip shows it read-only (no dropdown) until the next reset. Demo/live sessions keep the dropdown. | Enter, header chip, Facilitator |
| D11 | **Decisions list layout:**<br>• the Decision column takes at least 40% of the list width;<br>• titles clamp to 2 lines (full text in the detail panel);<br>• Status, Linked PRs and Thread render as one-line chips. | Decisions & links (overrides the cramped mockup columns) |

**Restated contracts (no decision needed):**
- Dependencies follows the ASN-03 F2 mockup: a mapping list plus "Selected mapping details", now including response identifiers (UD-13).
- Enter is the access-code form, then the persona picker.
- Facilitator is a hidden route behind the admin code, with mode, variant, persona (study), reset and (Should) log export.
- Layout: desktop browsers at 1280px or wider (NFR-US-04); light theme only.

**Journey storyboard:**
1. Enter → pick persona.
2. Pick a task (empty-state copy).
3. Watch the stages (progressive cards).
4. Read the top card: evidence → why.
5. Open the evidence or discussion (in-app).
6. Confirm / Not relevant / Remind later, with inline Undo.
7. "You're caught up."
8. Next day: Ready-only window, "Updated since your review".

### 13.2 Design tokens (D8)

These are the shared values every lane uses. A full design system is deferred to `/design-consultation` after the demo (see `TODOS.md`).

| Token | Value |
|---|---|
| UI font | IBM Plex Sans; body 16px, line-height 1.5; headings 20px and 24px |
| Code font | IBM Plex Mono 14px for code, diffs and IDs; tabular numerals |
| Base colors (CSS variables) | `--bg #FFFFFF`, `--surface #F7F8FA`, `--border #E3E6EB`, `--text #1A1D23`, `--text-muted #5B6270`, `--accent #2457D6` |
| Status colors | `--ok #1E7F4F`, `--warn #B25E09`, `--danger #B42318`, always paired with an icon and text (never color alone) |
| Diff rows | add `#E8F5EC`, remove `#FBEAEA`, plus the `+`/`−` markers |
| Contrast | All text colors are at least 4.5:1 on white |
| Spacing | 4 / 8 / 12 / 16 / 24 / 32 px |
| Radius, borders, shadows | 6px for controls, 8px for cards; 1px borders; no shadows except popovers (`0 4px 12px rgba(0,0,0,.08)`) |
| Components | `StatusChip` (icon + text from `shared/vocabulary`), `EvidenceRow`, `ChangeCard`, `ListDetail` (60/40), `SegmentedControl` (nothing selected by default), `Button` (primary / secondary / quiet; all review buttons secondary and equal weight) |

### 13.3 Per-screen states (D4)

| Screen / feature | Loading | Empty | Error | Success | Partial |
|---|---|---|---|---|---|
| Catch-up, no task picked | — | "Pick one of your tasks to see what changed since <date>." (picker focused). No tasks: "No tasks assigned to <persona> in <repo>. [See all updates]" | — | — | — |
| Catch-up run | Stage strip with the active stage named; card skeletons; cards appear as they finish (D3) | "No changes affect <task> since <date>. [See all updates (N)]" + freshness line | Failed: "Catch-up couldn't finish. Showing all updates without AI." + All-updates list + Retry. Interrupted: "Catch-up interrupted. [Retry]" | Ranked cards + "Updated <time> · Slack coverage: …"; when all done, "You're caught up" (D6) | Banner: "Slack couldn't be reached. GitHub results are shown. Nothing is skipped: your next catch-up starts from <date>. [Retry]"; affected cards show "Evidence unavailable" |
| Catch-up, no mapping | — | Card: "Limited task context: this task has no mapped components. [Add a mapping] [See all updates]" | — | — | — |
| AI budget reached | — | — | Banner: "AI analysis is paused for today. Rule facts and All updates still work." Cards keep facts and show "Impact uncertain" | — | — |
| Decisions & links | Stage strip while scanning | Before any scan: "No decisions found yet. Scan discussions to look for decisions in #backend-api and #frontend." + [Scan discussions] | "Slack couldn't be reached. [Retry]" | Decision list (D11) | "Some channels couldn't be read: #x" |
| Review queue | List skeleton | "Nothing needs review." | — | Item list + detail with item header (D2) | — |
| Evidence panel | Inline skeleton | — | "Evidence unavailable [Retry evidence]"; Confirm, Not relevant and Dismiss disabled with that reason; Remind later stays available (R2-10) | Excerpt + "Open original (needs access)" | "Changed since analysis: check it again before confirming." |
| Any save | Button spinner, disabled | — | Conflict: "Alex changed this at 14:02. Reloaded." · Reset: full screen "This session was reset by the facilitator. Pick a persona to continue." · Network: "Couldn't save. [Retry]" | Inline "Confirmed by you · Undo" | — |

---

## 14. Testing and verification

Test layers (as in PC §4.14):
- unit tests (pure rules, validators, SM tables);
- golden scenario tests (in-process, fixture ports, in-memory SQLite; the **merge gate**, run in CI);
- API tests;
- architecture tests (import rules, no write methods on ports, no scenario literals outside fixtures and seed, table classes, no `dangerouslySetInnerHTML`, canary strings never stored or logged);
- Playwright E2E (Should);
- a live smoke script;
- LLM evals.

**Required proof added by this design** (beyond PC §4.14):

| Behavior | Test |
|---|---|
| Scan extracts S-1/S-2; a second scan makes 0 LLM calls | golden (D7) |
| A re-read after a new reply keeps the same DEC-n and human status; 0 duplicates | golden (D8) |
| Run snapshot shape; first stage visible < 1 s; supersede | API (D9) |
| Undo after another user's later action → 409 showing it; repeated undo reaches v1 | API (D10) |
| Variant 5a renders "Agreed, not verified" and passes validation; no fixture path sets `human_status` | golden (D11, OVC1) |
| A Slack failure → Partial → the next window starts at the old point and shows the missed thread | golden (D13) |
| A typo commit doesn't re-queue; a contract change → "Updated since your review" | golden (D14) |
| A reply on a root older than the window is found | golden (C3) |
| A comment-only mention or `session.user_name` → "Impact uncertain"; `profile.user_name` → cited | unit (C4, D20) |
| An edited message → "Changed since analysis" | golden (C5) |
| An S-4 off-topic thread → 0 LLM requests | golden (C6) |
| Expanding the full evidence is logged as "expanded full evidence"; the study sheet records detection and inline-excerpt use separately (pilot: one rejection from the excerpt, one after expanding) | golden + study pilot (C7, R2-17) |
| A stale-epoch mutation (including the second-tab case) → 409 RESET | API (C2, OVC2) |
| Confirm makes 0 source calls | API (C9) |
| `allowedActions` present on every item DTO | architecture (C10) |
| Cache, fixtures and variants share `requestKey` | unit (C11) |
| An idle PR is re-checked after a component edit | golden (OVC3) |
| Two PRs with identical patches keep separate assessments | unit (OVC4) |
| With barriers, an old analysis finishes after a same-timestamp edit, a reaction removal, a force-push or a mapping change (also two personas, and a scan overlapping a catch-up): current facts match the current observation | golden barrier tests (R2-3) |
| The first-run window persists across a Partial | golden (OVC6) |
| A base-branch change after the fork is not attributed to the PR. The same field removal is found while the PR is open and after ordinary, squash and rebase merges; a release-branch merge is not "Affects main"; a head change during retrieval gives a consistent result | unit + Git fixture repo (R2-2) |
| Variant 5b shows exactly one (wrong) link for its decision | golden (D18) |
| E-1 smoke: root, reply, reaction and permalink read live | recorded smoke result (D19) |
| Every state in §13.3 renders its exact copy and next action | golden/E2E (D4) |
| An expanded card never moves while later cards arrive | component test (D3) |
| Confirm is enabled without opening the full evidence. While evidence is unavailable, only Retry and Remind later are enabled. Every closing action and Undo is exercised with available, changed, unavailable and expired evidence; API and UI offer identical actions | component + API (D5, R2-10) |
| Keyboard-only path through the core flow; focus ring visible; landmarks present; live region announces stages | E2E + automated axe check (D9) |
| A persona switch is refused after a study reset | API (D10) |
| Confirm version A, then introduce contradictory B in the same thread. Rescan, reload, inspect the link and undo a later action: A keeps its verifier and evidence; B is confirmed only after a new action on B | golden (R2-1, P0) |
| First catch-up, warm catch-up, scan, budget refusal and interruption all complete using only the published `queries/` and named commands; the module graph is acyclic | architecture + golden (R2-4) |
| A contract with only local fragments resolves; one with external refs gives "incomplete evidence" with zero file/network reads | unit with instrumented resolvers (R2-5) |
| An unthreaded new proposal, an old referenced thread, and more history than one run can read (relevant item on the last page): eventual discovery, truthful Partial coverage, bounded calls | golden (R2-6) |
| From a Monday cursor, a Friday-only custom run and then an automatic run: the Tuesday item appears. Also a first-ever custom run, and a custom run overlapping an automatic one | golden (R2-7) |
| Two overlapping tasks with disjoint windows, restart, reload each latest view: exact membership, order, freshness and coverage (incl. empty and Partial runs) | golden (R2-8) |
| One item of each type (incl. a decision without a PR), two personas: counts and destinations correct; a shared resolution updates both queues | golden + API (R2-9) |
| Cross-persona personal read, action and undo (two sessions, plus a same-browser switch) are denied with no audit change; both personas can review a shared decision; a fresh study session gets its locked persona | API (R2-11) |
| Fake provider, nearly exhausted cap: racing requests, maximum output, retry and restart after dispatch never push settled + outstanding above the cap; a refused attempt makes zero calls | unit + API (R2-12) |
| An off-script synthetic canary next to approved scenario data never reaches fixtures, the DB or logs; the offline F1–F5 scenario still passes | architecture (R2-13) |
| Monday's catch-up sees the PR; only Tuesday's Slack agreement is added: the next default catch-up suggests exactly one link and causes no duplicate impact review and no extra impact-model call; unrelated chat produces no link | golden (R2-14) |
| Two components, one valid citation, both task orders: the shared score, rationale and human status are identical | golden (R2-15) |
| Verify a mapping, change only its receiver: the mapping needs verification again and its impacts show "Dependency not verified" | golden (R2-16) |
| `judge_link` quality on S-1 / S-2 / the 5b pair | eval (Increment 2) |

**Tests dropped from PC:** NDJSON stream framing (D9) and arbitrary-event undo (D10).

The QA test plan is at `~/.gstack/projects/Final_Project/karthikeyank-unknown-eng-review-test-plan-20261128-210935.md` (local to the reviewer's machine).

---

## 15. Requirement amendments (applied to RA v1.3 as UD-8…UD-17)

| UD | Requirement | Change | Decision |
|---|---|---|---|
| UD-8 | FR-IE-09, NFR-CO-01 | Adds "Scan discussions" as a user-initiated trigger; user-initiated runs may finish after the request returns | D7, D9 |
| UD-9 | FR-IE-10 | The fact key replaces "PR head SHA" as the re-analysis trigger | D14 |
| UD-10 | FR-EV-03, §12 S-5a | 5a shown as "AI-inferred: Agreed, not verified"; S-2 includes a non-agreeing second-author reply | D11, OVC1 |
| UD-11 | FR-SRC-03 | "an expiry date, or a documented revocation date where the provider has none" | D12 |
| UD-12 | SM-6 | The window advances on Ready only | D13 |
| UD-13 | FR-DM-01 | Mappings include response identifiers | D20 |
| UD-14 | §12 S-5b | 5b retargeted to a separately seeded pair with no explicit reference | D18 |
| UD-15 | NFR-US-03 | Four core-flow accessibility rules (keyboard, focus ring, landmarks, live region) become Must; full screen-reader testing stays Should | design D9 |
| UD-16 | FR-ID-02 | In study sessions the facilitator sets and locks the persona; demo/live sessions keep persona selection | design D10 |
| UD-17 | NFR-PR-01 | Bounded exception to "fetch only within the window": in allowlisted channels only, CAAC may read thread starts up to 30 days before the window, replies of known decision threads, and threads explicitly referenced by candidate PRs, so replies on older threads aren't missed. Content sent to the model stays prefiltered | round-2 Q4 (R2-6) |

---

## 16. Gaps that neither proposal met, and the fix

| Gap | Requirement | Fix |
|---|---|---|
| No team-side way to verify decisions before a developer returns | FR-DL-01/03, UD-4, CON-08 | D7 |
| Replies on older threads were invisible | FR-DL-12, SM-1 freshness | C3 |
| Duplicate decisions on re-extraction | FR-SRC-05 | D8 |
| "Open original" unusable by study participants | FR-RV-03, the A3§6 measure | C7 |
| Undo could erase teammates' actions (PC) or was undefined (PX) | NFR-AU-01 | D10 |
| A PoC-first plan didn't fit the same-day constraint; the merge gate was circular | CON-04 | D6, D19 |
| Two requirement contradictions | FR-EV-03 vs SM-1; FR-SRC-03 vs Slack | D11, D12 |
| Off-topic chat sent to the LLM (PC) | NFR-PR-01 | C6 |
| Planted errors would never display (5a) or not be the only error (5b) | FR-EV-03 | OVC1, D18 |

---

## 17. Scorecard (bias check: the reviewer also wrote PC)

| | PC (Claude) | PX (Codex) |
|---|---|---|
| Topology | single service + SQLite | same |
| Concreteness | high: schemas, LLM contracts, threshold tables, per-ID traceability | lower: prose rules, ranged traceability, no thresholds |
| Right where the other was wrong | closed AI vocabulary; no token rotation; no receipt or revision tables; concrete confidence and classification tables | thread discovery; window cursor; stale-tab fencing; evidence digests; read-access citations; server allowedActions; assessment reuse across unrelated commits |
| Flaws only in this proposal | 9 | 3 |
| Flaws in both | 6 (PoC-first timeline, no CI, no scan trigger, unstable decision identity, unusable "Open original" for participants, two progress transports) | same |

**Verdict:** PC supplies the structure and specifics; PX's correctness ideas win 7 contested points. Part of PX's lower flaw count is that it specifies less. Codex (the PX author) also served as the outside voice; its 10 findings were verified against the source documents before adoption (8 corrections, 3 decisions).

---

## 18. Work packages and parallel lanes

| Step | Modules | Depends on |
|---|---|---|
| WP0 contracts: DTOs, SM tables, ports, schema, requestKey, fact key, epoch, allowedActions | `shared/`, `server/rules` (SM tables), `server/store` (schema) | — |
| E-6 host check + E-1 live Slack smoke | deploy config, `scripts/` | — (the Slack port contract freezes after E-1) |
| WP1 sources (fixture first; thread discovery, digests, per-thread/PR evidence) | `server/sources` | WP0 |
| WP2 rules (merge-base contract diff, receiver-traced citations, prefilter, fact key) | `server/rules` | WP0 |
| WP3 LLM gateway, fixture replay, variants 5a/5b | `server/llm` | WP0 |
| WP4 commands + queries: audit, undo-latest, reset, observation compare-and-swap, decision versions, spend reservations, owner scoping, typed queue projection | `server/commands`, `server/queries`, `server/store` | WP0 |
| WP6 client (in-app evidence, allowedActions, polling) | `client/` | WP0 |
| WP7 hand-written fixtures (incl. S-2 non-agreeing reply, the extra 5b pair), golden suite, CI | `fixtures/`, `test/`, `.github/` | WP0 |
| WP5 pipeline + http (runs, scan, snapshot) | `server/pipeline`, `server/http` | WP1–WP4 |
| Increment 2: live adapters, E-3/E-4/E-5, judge_link eval (no record mode, R2-13) | `server/sources`, `server/llm`, `scripts/` | Increment 1 |

- **Lanes:** WP1 · WP2 · WP3 · WP4 · WP6 · WP7 run in parallel after WP0. WP5 starts once WP1–WP4 interfaces are merged.
- **Conflict flags:** `shared/` and the SM tables freeze after WP0; changes go through the WP0 owner.

---

## 19. Risks and experiments

| ID | Assumption / risk | Experiment | When |
|---|---|---|---|
| E-1 | The read-only bot can read the root, replies, reactions and permalinks in the real channel | 15-minute smoke test | Increment 1, before the Slack port freezes (D19) |
| E-6 | The volume survives redeploys; the cookie works in Safari; better-sqlite3 runs on the host; polling works through the proxy | Deploy a hello-world image | Increment 1, alongside WP0 |
| E-3 | Cold catch-up ≤ 20 s p90, warm ≤ 3 s; cost per run known | Scripted runs | Increment 2 |
| E-4 / E-5 | Extraction accuracy and stability; injection never yields a confirmed status; explanations stay grounded | 10 runs per case | Increment 2 |
| E-2, E-7…E-10 | As in PC §9 | — | During implementation |
| R | Automation bias, which the architecture cannot remove | Planted-error study (5a, 5b) | Study |

Unverified premises are carried from the review: Safari third-party cookies, free Postgres tiers pausing, OpenAI budget enforcement, the GitHub PR-files cap, and proxy buffering. They no longer matter for transport now that runs are polled.

---

## 20. Traceability (all 118 requirement and constraint IDs)

**Components:**

| Code | Component | Code | Component |
|---|---|---|---|
| UI | client | VOC | shared/vocabulary |
| HTTP | server/http | CMD | server/commands |
| PIPE | server/pipeline | RULES | server/rules |
| LLM | server/llm | SRC | server/sources |
| FIX | fixtures + fixture adapters | ST | store/schema |
| AUD | audit + undo | RST | reset + seed |
| OPS | ops tables | CFG | config |
| DEP | deployment | DOC | docs/README |

**Verification:**

| Code | Method | Code | Method |
|---|---|---|---|
| Tu | unit | Tg | golden |
| Ta | API | Tx | architecture |
| D | demo | I | inspection |
| A | measurement | U | user study |
| E-n | experiment | Ev | LLM eval |

"=PC" means unchanged from PC §11.

| ID | Component(s) | Verification | Change |
|---|---|---|---|
| FR-CU-01 | UI, HTTP /tasks, SRC | D, Ta | =PC |
| FR-CU-02 | PIPE, RULES relevance + prefilter, SRC guards | Tg | C6 |
| FR-CU-03 | RULES, PIPE | Tu | =PC |
| FR-CU-04 | PIPE, UI evidence panel | D, I | C7 |
| FR-CU-05 | PIPE, RULES | Tg | =PC |
| FR-CU-06 | HTTP /updates, UI | D, Tg | =PC |
| FR-CU-07 | UI, HTTP /runs, ST catchup_state.last_view_json, OPS catchup_run | D, Ta, Tg | D9, D13, R2-8 |
| FR-CU-08 | ST catchup_state, CMD, PIPE | Tg | D13, OVC6, R2-7 |
| FR-CU-09 | PIPE, UI | Tg | §13.3 copy (design D4) |
| FR-DM-01 | ST component_endpoint, CMD | Ta | D20 (UD-13) |
| FR-DM-02 | ST component_path | Ta | =PC |
| FR-DM-03 | ST task_component | Ta | =PC |
| FR-DM-04 | HTTP, CMD, AUD, UI | D, Ta | D5 |
| FR-DM-05 | RST, FIX | I, Tg | =PC |
| FR-DM-06 | ST (verified_version), UI, VOC | Tu, I, Tg | R2-16 |
| FR-DM-07 | PIPE, SRC tree@head, CMD | Tg | D5 |
| FR-DM-08 | RULES, PIPE | Tg | =PC |
| FR-IE-01 | PIPE, RULES, LLM explain_impact | D, Tg | =PC |
| FR-IE-02 | SRC GitHub (PR base/head + patch), RULES contract diff | Tu, E-2, Git fixture repo | R2-2, R2-5 |
| FR-IE-03 | RULES citations (component commit + path) | Tu, Tg | C4, D20, R2-2 |
| FR-IE-04 | LLM fixed action list, UI advisory list | D, Tu | design D1 |
| FR-IE-05 | VOC, UI | I | =PC |
| FR-IE-06 | RULES, PIPE, UI | Tg | =PC |
| FR-IE-07 | UI evidence panel, HTTP /evidence | D | C7 |
| FR-IE-08 | SRC (no writes), VOC | I, Tx | =PC |
| FR-IE-09 | PIPE runs, HTTP | Tx, Ta | D7, D9 (UD-8) |
| FR-IE-10 | ST assessment, RULES fact key, CMD | Tg | D14, OVC3, OVC4 (UD-9) |
| FR-IE-11 | PIPE run snapshot, UI polling | D, Ta | D9 |
| FR-IE-12 | RULES (derived at read) | Tu | OVC4 |
| FR-DL-01 | PIPE, SRC discovery, LLM extract_decisions | Tg, D, E-4 | D7, D8, C3 |
| FR-DL-02 | ST ai_status/human_status, RULES SM-1 | Tu | =PC |
| FR-DL-03 | LLM closed vocabulary, CMD, ST decision_version, VOC | Tu, Tg | D11, R2-1 |
| FR-DL-04 | ST decision_version.evidence_json (IDs + digests), SRC, HTTP /evidence | Tu, Tg | C5, R2-1 |
| FR-DL-05 | PIPE (incl. re-linking known PRs), RULES pair-wide signals, LLM judge_link | D, Tg, Ev | judge_link eval, R2-14, R2-15 |
| FR-DL-06 | RULES confidence | Tu | =PC |
| FR-DL-07 | UI, HTTP /links | I | =PC |
| FR-DL-08 | RULES headline, VOC | Tu, Tg | =PC |
| FR-DL-09 | HTTP, CMD, AUD | D, Ta | =PC |
| FR-DL-10 | HTTP, CMD, AUD | Ta | D10 |
| FR-DL-11 | HTTP POST /links, UI | D | =PC (Should) |
| FR-DL-12 | LLM, SRC discovery, ST flag | Tg | C3, D8 (Should) |
| FR-DL-13 | CMD, UI | D | =PC (Should) |
| FR-RV-01 | QUERIES typed queue projection, HTTP /review-queue, UI | D, Tg | R2-9 |
| FR-RV-02 | CMD submitSuggestions | Tg | D5 |
| FR-RV-03 | HTTP /evidence, SRC, UI | D | C7, C9 |
| FR-RV-04 | CMD, RULES SM tables, allowedActions | Tu, Ta | C10 |
| FR-RV-05 | AUD, CMD | Ta, Tg | D10 |
| FR-RV-06 | PIPE, HTTP evidence retry, CMD eligibility | Tg, Ta | C9, R2-10 (only Retry / Remind later while unavailable) |
| FR-RV-07 | HTTP, AUD | D | =PC |
| FR-RV-08 | SRC (no writes), VOC | I, Tx | =PC |
| FR-RV-09 | CMD, lazy snooze | Tu | "tomorrow" = 09:00 browser TZ |
| FR-RV-10 | ST scoping, HTTP/CMD owner checks | Ta | R2-11 |
| FR-SRC-01 | SRC GitHub (PR object base/head, PR files patch) | Tu, E-8, smoke | R2-2 |
| FR-SRC-02 | SRC Slack | Tu, E-1 | C3, D19 |
| FR-SRC-03 | CFG, SRC guards | I | D12 (UD-11) |
| FR-SRC-04 | CFG | I | =PC |
| FR-SRC-05 | ST unique keys, CMD compare-and-swap | Tg | D8, R2-3 |
| FR-ID-01 | HTTP session, limiter | Ta | per-IP limit tuned |
| FR-ID-02 | HTTP, UI, cookie, Facilitator reset | D, Ta | design D10 (UD-16) |
| FR-ID-03 | CFG roster | I | =PC |
| FR-ID-04 | SRC GitHub (filter PRs) | Tu, E-8 | =PC |
| FR-EV-01 | DOC runbook, FIX, RST | D | D18 (extra seeded pair) |
| FR-EV-02 | FIX at every port | D, Tg | D6 (hand-written first) |
| FR-EV-03 | FIX variants at the LLM port | Tg, D | D11, D18, OVC1 (UD-10, UD-14) |
| FR-EV-04 | RST, epoch | Tg, Ta | C2, OVC2 |
| FR-EV-05 | HTTP admin guard, UI hidden route | Ta | =PC |
| FR-EV-06 | OPS study_event ("expanded full evidence") | A | C7, R2-17 (Should) |
| FR-DEF-01 | — (extension point: webhook adapter → PIPE) | I | =PC |
| FR-DEF-02 | — (extension point: mapping suggestions → CMD) | I | =PC |
| FR-DEF-03 | — (extension point: new source ports) | I | =PC |
| FR-WONT-01 | no write ports | I, Tx | =PC |
| FR-WONT-02 | no score code | I | =PC |
| FR-WONT-03 | no write ports; read-only tokens | I, Tx | =PC |
| FR-WONT-04 | not built | I | =PC |
| FR-WONT-05 | not built | I | =PC |
| NFR-TR-01 | schemas, URL builders | Tu | =PC |
| NFR-TR-02 | LLM validators | Tu | =PC |
| NFR-TR-03 | VOC | I, snapshot | =PC |
| NFR-TR-04 | RULES confidence | Tu | =PC |
| NFR-TR-05 | UI layout | I, U | design D5 |
| NFR-TR-06 | INV-02 | Tg | D11 |
| NFR-SF-01 | SRC ports, tokens | I, Tx | =PC |
| NFR-SF-02 | — | I | =PC |
| NFR-PR-01 | SRC guards, RULES prefilter | I, Tg | C6, UD-17 (bounded lookback) |
| NFR-PR-02 | LLM redaction | Tu, E-7 | =PC |
| NFR-PR-03 | ST schema (IDs and digests only); hand-written fixtures only | Tx canary, I | C5, R2-13 |
| NFR-PR-04 | DOC README | I | =PC |
| NFR-SEC-01 | CFG, DEP | I, secret scan | =PC |
| NFR-SEC-02 | LLM framing, validators, contract parser without external refs | Tu, E-4 | R2-5 |
| NFR-SEC-03 | HTTP limiter, LLM ledger (scan included, worst-case reservation) | Ta, Tu, E-10 | D7, R2-12 |
| NFR-SEC-04 | DEP, HTTP | I, E-6 | =PC |
| NFR-PF-01 | PIPE parallelism, caches, polling | A, E-3 | D9 |
| NFR-PF-02 | PC §4.13 levers | A | =PC |
| NFR-CO-01 | no scheduler (INV-16) | Tx | UD-8 |
| NFR-CO-02 | LLM input builders | I, Tu | =PC |
| NFR-CO-03 | OPS llm_ledger, catchup_run | A | =PC |
| NFR-RL-01 | PIPE source isolation, card flags, coverage bound | Tg | OVC6 |
| NFR-RL-02 | FIX, laptop image | D | D6 |
| NFR-RL-03 | LLM gateway | Tu | =PC |
| NFR-US-01 | UI | I | =PC |
| NFR-US-02 | LLM length validator, UI | I, U | =PC |
| NFR-US-03 | UI, VOC, tokens (§13.2) | I, E2E, axe | design D9 (UD-15: core rules Must) |
| NFR-US-04 | UI | D, E-6 | =PC |
| NFR-US-05 | UI | I | =PC (Could) |
| NFR-AU-01 | AUD | Tu, Ta | D10 |
| NFR-DP-01 | DEP | D | =PC |
| NFR-DP-02 | DEP volume, boot check | E-6, D | =PC |
| NFR-DP-03 | DOC | I | =PC |
| NFR-MT-01 | WP0, `shared/`, CI | I | C8 |
| NFR-MT-02 | FIX and seed only (INV-20) | Tx | =PC |
| CON-01 | whole architecture; FIX; OPS | D, A, U | =PC |
| CON-02 | React, Node/TS, OpenAI, GitHub REST, Slack Web API, JSON | I | =PC |
| CON-03 | CFG, DEP | I | =PC |
| CON-04 | §2 increments, §18 lanes | I | D6, D19 |
| CON-05 | approval gates (publishing, demo repo, CI push) | I | =PC |
| CON-06 | INV-01/02/03, FR-WONT | Tx, I | =PC |
| CON-07 | single instance, single DB | I | =PC |
| CON-08 | shared, attributed decisions and links; Scan discussions | D | D7 |

---

## 21. Round-2 corrections (Codex adversarial review, 2026-11-28)

**Codex's verdict was CHANGES REQUIRED: 1 P0, 13 P1, 3 P2.** Every finding was checked against this document and the requirements, and all 17 were accepted. Two were reproduced directly:
- In a throwaway Git repo, the merge-base comparison returned an empty diff after a normal merge (R2-2).
- The OpenAPI parser resolves external `$ref`s by default (R2-5).

Owner decisions on 2026-11-28:
- **Q1:** apply all corrections.
- **Q2:** store the latest run's card IDs.
- **Q3:** while evidence is unavailable, only Retry and Remind later.
- **Q4:** a bounded lookback exception in NFR-PR-01 (UD-17).

The correction text is normative in the sections listed.

| ID | Sev | Finding | Correction | Where |
|---|---|---|---|---|
| R2-1 | P0 | A human confirmation could be shown on a different conclusion than the one reviewed | Immutable `decision_version`; human status, attribution and confirmed links bind to a version; a material change creates a new pending version | §1, §4, §8, §12 INV-29, §14 |
| R2-2 | P1 | A merged PR's diff could become empty; citations lacked a commit | The PR's recorded base/head + preserved patch; component commit + path in citations; "Affects main" only for merges into the default branch | §1, §5, §6, §12 INV-28, §14 |
| R2-3 | P1 | A late, slow run could overwrite newer evidence | `source_observation` with per-subject numbers; compare-and-swap installation and publication | §1, §4, §5, §9 item 4, §12 INV-27, §14 |
| R2-4 | P1 | The pipeline had no permitted way to read what it needs | A read-only `queries/` module; named commands (beginRun, submitSuggestions, finishRun, reserveSpend, settleSpend); acyclic graph | §1, §3, §18, §14 |
| R2-5 | P1 | Contract parsing could read files/URLs named in a PR | External `$ref` resolution disabled; "incomplete evidence" instead | §1, §6, §10, §12 INV-30, §14 |
| R2-6 | P1 | New unreplied proposals missed; capped windows never finished | Include roots created in the window; resumable slices; budgeted known-thread refresh; bounded lookback (UD-17) | §5, §10, §15, §14 |
| R2-7 | P1 | A custom-range run could move the automatic cursor | The cursor moves only for automatic, fully covered Ready runs; the window kind is captured at admission | §1, §4, §5, §14 |
| R2-8 | P1 | "Your last catch-up" couldn't be rebuilt after a restart | `catchup_state.last_view_json` (IDs only) | §1, §4, §5, §14 |
| R2-9 | P1 | The queue didn't define its three item types | Typed queue projection with per-type counts, actions and destinations | §4, §8, §14 |
| R2-10 | P1 | Rules for unavailable or changed evidence conflicted | While unavailable, only Retry and Remind later; a changed Slack citation re-queues the decision, not the impact; commands re-check eligibility | §9 item 9, §13, §14 |
| R2-11 | P1 | Personal objects had no ownership rule | The persona always comes from the session; personal objects scoped to persona + epoch; study lock enforced on the server | §8, §12 INV-32, §14 |
| R2-12 | P1 | An estimated reservation could overrun the spend cap | Reserve worst case per attempt; ambiguous dispatches stay charged | §4, §9 item 8, §12 INV-31, §14 |
| R2-13 | P1 | Record mode would store real Slack text in `fixtures/` | Record mode dropped; fixtures hand-written only | §1, §2, §12 INV-33, §18, §14 |
| R2-14 | P1 | A discussion that arrives after its PR was never linked | Catch-up re-judges new or changed decision versions against already-known relevant PRs | §5, §14 |
| R2-15 | P2 | A shared link score depended on which task was opened | The shared score uses pair-wide signals only; the component citation shows on the card | §4, §6, §14 |
| R2-16 | P2 | Editing a verified mapping kept the old verifier | A material edit clears verification (`verified_version`) | §4, §6, §14 |
| R2-17 | P2 | "Evidence opened" mismeasured how participants checked evidence | The event is renamed "expanded full evidence"; inline-excerpt use is recorded via think-aloud; detection is reported separately | §13.1, §14 |

**Still unverified:** live provider behavior (Slack/GitHub), deployed latency, and the exact `swagger-parser` option name. These are covered by E-1, E-3, E-6 and E-8 after approval.
