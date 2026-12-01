# E-1 Slack sandbox smoke

The read-only probe and its fake-client tests are in [scripts/e1-slack-smoke.ts](../../scripts/e1-slack-smoke.ts) and [test/unit/sources/e1-smoke.test.ts](../../test/unit/sources/e1-smoke.test.ts). The live run awaits the sandbox.

Use [scenario runbook Part B](../runbooks/scenario-runbook.md#part-b-e-1-live-slack-check-increment-1-about-15-minutes) to set up and mutate the scratch threads. Start with the existing read-only bot token in `E1_SLACK_TOKEN`, the `#caac-e1` channel ID in `E1_CHANNEL`, and the workspace domain in `E1_WORKSPACE`. Use `E1_DEPARTED_CHANNEL` when you reach step 6.

- Steps 1–5 use `node scripts/e1-slack-smoke.ts thread "$ROOT_TS"` with the appropriate root timestamp after each change.
- Step 6 uses `node scripts/e1-slack-smoke.ts departed` after removing the bot.
- Step 7 uses `node scripts/e1-slack-smoke.ts rate "$ROOT_TS"` on the step 1 root.

The probe checks the scratch channel’s name before reading it. Its output includes structure, IDs, the scripted text, a permalink comparison and error codes, including the first rate-limit response and its Retry-After value. The Slack port and permalink format remain provisional until the observed results are recorded here and compared with the design.
