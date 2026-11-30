# fixtures/

Hand-written scenario fixtures (R2-13: never recorded from live sources). WP7 fills this folder from
`docs/runbooks/scenario-runbook.md`; the formats are frozen in `shared/fixtures/` and `shared/baseline.ts`.

- `scenario/slack/`: `channels.json` and one `<key>.json` per thread (T1…T5)
- `scenario/github/`: `repo.json`, `issues.json`, `prs/<letter>.json`, and file contents under `files/`
- `llm/<task>/<requestKey>.json`: LLM outputs, named by `requestKey()`
- `variants/5a.json`, `variants/5b.json`: planted errors (fixture provider only, INV-11)
- `baselines/fixture.json`: the reset baseline
