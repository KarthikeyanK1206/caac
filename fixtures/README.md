# fixtures/

Hand-written scenario fixtures copied from `docs/runbooks/scenario-runbook.md` (R2-13: never recorded
from live sources). The formats are frozen in `shared/fixtures/` and `shared/baseline.ts`.
`test/golden/fixtures/` checks them against the runbook and against each other.

- `scenario/slack/`: `channels.json` and one `<key>.json` per thread. T4 spans two channels, so it is
  `T4a` (#backend-api) and `T4b` (#frontend). T5 waits for UD-30.
- `scenario/github/`:
  - `files/main/` is the fork point every PR branches from (the runbook's initial commit);
  - `files/pr-<n>/` holds each PR's head versions;
  - `repo.json` is main at reset: the fork point plus the merged PRs' (D, E, F) heads.
  - PRs A–F are #5–#10; #4 (an issue) and #11 (PR-G) are reserved for the 5b amendment.
- `baselines/fixture.json`: the reset baseline (runbook Part E; A-7).
- `llm-drafts/`: the hand-written LLM outputs, `default.json` and `variant-<v>.json`. Their IDs are
  symbolic (`<msg:T1#0>`, `<change:user_name>`, `<citation:user_name>`), because the real IDs and the
  request keys come from WP3's input builders.
- `llm/<task>/<requestKey>.json` and `variants/<v>.json` don't exist yet. A report-keys run of the golden
  harness (after WP5) records every call, and `node scripts/fixture-tools.ts materialize <calls.json>`
  writes them from the drafts, named by the real `requestKey()`.

Permalinks in PR bodies are tokens, `{{slack-permalink:<channelId>:<offsetMinutes>:<seq>}}`, because
message timestamps derive from the reset time; the fixture GitHub adapter replaces them.

Derived fields (patches, `additions`/`deletions`, blob SHAs, the synthetic commit IDs, the baseline's
digests and fingerprint) are written by `node scripts/fixture-tools.ts generate`, never by hand; `check`
fails when one is stale. The digest and fingerprint functions are provisional until WP1's exist.
