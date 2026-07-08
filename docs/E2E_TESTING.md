# End-to-end testing with Maestro.dev

This document covers the e2e layer that complements `bun test` (unit + module
tests) and the verification gate. Where Bun tests exercise services in
isolation, Maestro drives the rendered UI against the running dev server and
backs every flow to a numbered Acceptance Criterion in
`docs/business/acceptance-criteria.md`.

## Why Maestro

- One YAML format works for the web app today and the mobile-style touch
  flows that the field crew will eventually use on tablets.
- Flows are committed as text, reviewed in PRs, and re-run by anyone with
  Maestro installed — no record/replay binary blobs.
- Maestro Web drives a real browser (Chromium), so CSP, hydration, and
  client-side routing are exercised end-to-end. Tests that pass here prove
  the placeholder pages render under the production CSP nonce.

## Folder

```
e2e/maestro/
  config.yaml
  helpers/                # sub-flows reused via `runFlow:`
  flows/<area>/<scenario>.yaml
```

`e2e/maestro/README.md` is the operational quick-start. This document is the
authoring guide.

## Running flows

| Command                                         | Effect                                       |
| ----------------------------------------------- | -------------------------------------------- |
| `bun run e2e`                                   | Run every flow (excludes `manual` tag)       |
| `bun run e2e:smoke`                             | Run only `smoke` tag — `00-smoke/` directory |
| `bun run e2e:flow <path>`                       | Run a single flow file                       |
| `maestro test --include-tags ac-13 e2e/maestro` | Tag filter                                   |
| `maestro test --no-headless e2e/maestro`        | Run with visible browser for debugging       |

All commands require:

1. Dev server reachable at `http://localhost:3000` (`bun run dev`).
2. `maestro` CLI on `$PATH`. Install per
   <https://docs.maestro.dev/getting-started/installing-maestro>.

## Authoring a new flow

1. **Pick the AC.** Every flow header names at least one `AC-XX.YY`. If a
   single flow covers more than one AC, list them all in the `name:` field.
2. **Pick the location.**

   | If the flow is …                               | Put it under …       |
   | ---------------------------------------------- | -------------------- |
   | A boot / smoke / docs-renders check            | `flows/00-smoke/`    |
   | Login, refresh, logout, role transitions       | `flows/auth/`        |
   | SPK list, create, edit, process, additional UJ | `flows/work-orders/` |
   | Master Data CRUD pages or sidebar navigation   | `flows/master-data/` |
   | Print / reprint / redeem QR flows              | `flows/print/`       |

3. **Use the helper flows** in `helpers/` (`open-login.yaml`,
   `open-ongoing.yaml`) instead of repeating `openLink` + assertVisible setup.
4. **Tag the flow.** Always include the area tag (`auth`, `work-orders`,
   `master-data`, `print`) plus each `ac-XX` group. Add `smoke` only for the
   smallest possible check.
5. **Avoid sleeps.** Maestro retries `assertVisible` for up to its default
   timeout. If a flow is flaky, raise `timeout:` on the assertion, do not
   sprinkle `extendedWaitUntil`.

### Flow template

```yaml
appId: "http://localhost:3000"
name: "AC-XX.YY — <one-line scenario, in English>"
tags:
  - <area>
  - ac-XX
---
# Comment: which ACs this flow proves, and why each step exists.
- runFlow: ../../helpers/<setup>.yaml
- tapOn: "<visible label>"
- assertVisible: "<expected outcome>"
```

### What not to put in flows

- **API mocks.** Maestro hits the real dev server. If a test needs deterministic
  data, seed it via `bun run db:seed` (or extend `src/db/seed-dev.ts`) — never
  fake the HTTP layer.
- **Credentials.** Sprint-0 has no real login; the three role links are
  navigation shortcuts. When real auth lands, seed users via `db:seed` and
  drive `tapOn` on the form, not env-injected tokens.
- **Brittle text from imports.** Reference the actual Bahasa Indonesia copy
  the placeholder renders (e.g. `"Buat SPK (+)"`), not a paraphrased English
  version. The placeholder pages are deliberately the source of truth.

## AC coverage tracking

Sprint-0 flows cover the subset of ACs that the placeholder pages already
surface. The full matrix lives in `docs/business/acceptance-criteria.md`. When
a Sprint-1+ card implements real behaviour for an AC that the placeholder
already navigates, extend the existing flow instead of creating a duplicate.

| Area        | ACs covered today (Sprint-0)                                                                          |
| ----------- | ----------------------------------------------------------------------------------------------------- |
| Smoke       | n/a (boot health, OpenAPI docs render)                                                                |
| Auth        | AC-13.05, AC-13.06, AC-13.07, AC-15.01..03, AC-16.01                                                  |
| Work orders | AC-01.07, AC-02.01..10, AC-03.01, AC-05.01..06, AC-07.02, AC-09.01..09, AC-13.01, AC-13.04            |
| Master data | US-18 sidebar nav (per textual-design-superadmin)                                                     |
| Print       | AC-04.01..04, AC-12.02..03                                                                            |
| Cashier     | Sprint 4: AC-27.01 (cashier login → Pencairan Uang Jalan), AC-28.01..02, AC-29.01..08 (scan + redeem) |

Each new sprint extends the table. When a flow is removed (e.g. a placeholder
page is replaced by real UI that changes labels), the corresponding row moves
to the cards that own the new flow.

## Maestro MCP (Claude Code)

If the Maestro MCP is connected to the user's Claude config, an agent
authoring flows can run them directly through the MCP tools and read results
back into the conversation. The CLI commands in this document remain the
local source of truth — the MCP just removes the copy/paste step.

When the MCP is **not** connected, the agent must ask the user to run the CLI
and paste output, or describe expected output without claiming the flow has
been verified.

## CI

Maestro is run locally before requesting Tech Lead review (see
`docs/CODE_REVIEW_CHECKLIST.md` § E2E). Wiring `maestro test --headless` into
`.github/workflows/ci.yml` is tracked as a Tech-Lead deliverable; until that
lands, CI runs only the gate (`type-check`, `lint`, `fmt`, `test`, `build`).

## Troubleshooting

| Symptom                                              | Cause / Fix                                                                       |
| ---------------------------------------------------- | --------------------------------------------------------------------------------- |
| `assertVisible: "X"` times out and the page is blank | Dev server not running, or CSP blocks first paint. Open Chrome devtools manually. |
| `tapOn: "Y"` reports element not found               | Label changed in the placeholder page — update the flow, not the page.            |
| Browser opens but every flow fails immediately       | Maestro web driver not installed. Re-run the Maestro installer.                   |
| Flow passes locally, fails on a teammate's machine   | Different seed data. Run `bun run db:seed` to reset.                              |
