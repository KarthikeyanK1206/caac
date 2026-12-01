# Increment 1 acceptance record

## Local fixture handover · December 1, 2026

The fixture application is ready for local use. The E-1 sandbox checks are recorded. The hosted Railway probe exposed intermittent sign-in and write refusals that keep E-6 open. The Slack app's calendar revocation date, the deployed walkthrough and owner sign-off are also open. [Run the fixture application](../../README.md) · [E-6 results](e6-host-check.md).

| Check | Local result |
|---|---|
| `npm run gate` | Type-checking, lint, and dependency rules passed. 1,056 unit, 175 command, 223 golden, 28 API, 86 architecture, 220 component, and 8 Chromium tests passed. The gate reported zero tagged todos. |
| Browser walkthrough and accessibility | The tests exercised task selection, evidence, review saves, decisions, the queue, reset with each variant, the participant-session reset, and the study persona lock. Keyboard, focus, live-region, notice order, and axe checks ran in Chromium. [Browser tests](../../e2e/fixture-walkthrough.spec.ts) |
| Real fixture application without network access | The Docker image refused startup without the volume marker. With the marker in place, it served the SPA, finished the profile scenario with two cards in 10.4 seconds (250 ms polling), and restored the same run and cards after restart on SQLite. The API gate verifies the first stage appears within one second. [Offline smoke](../../scripts/offline-fixture-smoke.ts) · [Run API tests](../../test/api/tier-a.test.ts) |
| Source and host probes | The live E-1 probe verified Slack reads, edits, deletions, access loss and 30 consecutive successful thread reads. The E-6 image built and its local API tests verified the volume marker, signed secure cookie, cache headers and restart persistence. [E-1](e1-slack-smoke.md) · [E-6](e6-host-check.md) |
| Secret scan | Gitleaks 8.30.1 reported no findings in the tracked and unignored working files or across local Git refs. The configured exception applies to the exact `requestKey` SHA-256 field in the offline fixture paths. [Gitleaks configuration](../../.gitleaks.toml) |

## Requirement evidence

[Design §20](../architecture/revised-design.md#20-traceability-all-118-requirement-and-constraint-ids) maps each requirement to its components and proof methods. [Plan Appendix A](../plans/increment-1-implementation-plan.md#appendix-a--design-14-required-proof--work-packages) maps the testable criteria to suites. [Plan Appendix B](../plans/increment-1-implementation-plan.md#appendix-b--design-20-components--work-packages) maps the components to work packages.

| Proof method | Local evidence |
|---|---|
| Tu, Tg | [Unit tests](../../test/unit), [command tests](../../test/commands), [golden scenario and barrier tests](../../test/golden), and [component tests](../../client/src). The state-table proof combines the API cases, client-rendering tests, and the browser-only checks specified by plan A-4. |
| Ta, Tx | [API tests](../../test/api) and [architecture tests](../../test/arch) cover session and persona boundaries, request and response schemas, read-only source ports, commands, and dependencies. |
| D | The local Chromium walkthrough and offline image smoke cover fixture operation. The deployed Chrome and Safari walkthrough, screenshots and redeploy are open. |
| E-2, E-7 | [Contract parser spike](wp2-spike.md) and [LLM unit tests](../../test/unit/llm), including redaction. |

### Inspection checklist

- [x] Evidence excerpts and original-source links are present. Required uncertainty and decision labels come from the shared vocabulary. The browser checks exercise the keyboard path, ordered notices and focus. `FR-CU-04`, `FR-IE-05`, `FR-DL-07`, `NFR-TR-03`, `NFR-TR-05`, `NFR-US-01`–`03`. [Evidence route](../../server/http/routes/evidence.ts) · [Vocabulary](../../shared/vocabulary.ts) · [Browser tests](../../e2e/fixture-walkthrough.spec.ts)
- [x] Fixture reset loads the scenario baseline, and mapping versions carry their verification state. Fixture personas and source allowlists come from configuration. Source scope and bounded lookback are enforced in the pipeline and guards. `FR-DM-05`, `FR-DM-06`, `FR-SRC-03`, `FR-SRC-04`, `FR-ID-03`, `NFR-PR-01`. The Slack sandbox app revocation date is open. [Fixtures](../../fixtures/README.md) · [Configuration](../../config) · [Source guards](../../server/sources/guards.ts)
- [x] The source interfaces are read-only. The fixture architecture has no live writes, automatic source edits, background ingestion, developer scoring, or private-message inputs. The stored input evidence uses identifiers and digests. `FR-IE-08`, `FR-RV-08`, `FR-DEF-01`–`03`, `FR-WONT-01`–`05`, `NFR-SF-01`, `NFR-SF-02`, `NFR-PR-03`, `CON-06`. [Source ports](../../server/sources/ports.ts) · [Schema](../../server/store/migrations) · [Architecture tests](../../test/arch)
- [x] The README records local and hosted configuration, secrets, one instance and one database, the offline fallback, and potential LLM provider retention. OpenAI and live source integrations are Increment 2. The shared contracts and CI definition are in the repository. `NFR-PR-04`, `NFR-SEC-01`, `NFR-SEC-04`, `NFR-CO-02`, `NFR-DP-03`, `NFR-MT-01`, `CON-02`–`05`, `CON-07`. Host TLS remains open under E-6. [README](../../README.md) · [Shared contracts](../../shared) · [CI](../../.github/workflows/ci.yml)
- [ ] `NFR-US-05` is a Could item. Relative timestamps with absolute local time on hover remain open.

## Remaining for Increment 1 sign-off

1. Record the Slack sandbox app's calendar revocation date in the README once the hosting trial starts. The owner plans to revoke access after seven days. [E-1 results](e1-slack-smoke.md)
2. Resolve the ingress trust blocker found by the [Railway E-6 probe](e6-host-check.md), then rerun host acceptance before app deployment.
3. Obtain the separate app deployment approval. Verify the deployed walkthrough in Chrome and Safari, including all reset variants, study persona lock and two participant sessions. Record screenshots and confirm the SQLite state survives a redeploy.
4. Obtain owner sign-off. GitHub publishing, a remote and merging to `main` require separate approval.

Design §14.88 and experiments E-3, E-4, E-5, E-8 and E-10, including the LLM eval (Ev), are scheduled for Increment 2. The §14.12 study pilot and the study and measurement methods (U, A) remain open. Local test results cover the corresponding application and logging behavior where the plan assigns those to Increment 1.
