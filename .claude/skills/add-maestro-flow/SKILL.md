---
name: add-maestro-flow
description: Add a Maestro.dev e2e flow that proves an Acceptance Criterion against the running dev server. Use when a sprint card touches UI behaviour or page navigation that AC-XX.YY describes.
---

# Add a Maestro flow

Use this skill when a sprint card implements (or modifies) UI navigation or
behaviour that maps to a numbered Acceptance Criterion in
`docs/business/acceptance-criteria.md`. The deliverable is one new (or
updated) `.yaml` flow under `e2e/maestro/flows/` plus an entry in the
AC-coverage table inside `docs/E2E_TESTING.md`.

Authoring reference: [`docs/E2E_TESTING.md`](../../../docs/E2E_TESTING.md).
Operational quick-start: [`e2e/maestro/README.md`](../../../e2e/maestro/README.md).

## Steps

1. **Identify the AC.** Find the row in
   `docs/business/acceptance-criteria.md` (or the sprint-N file). Note the
   `AC-XX.YY` id and the user persona.
2. **Pick the directory.**

   | If the flow is …                                | Put it under …            |
   | ----------------------------------------------- | ------------------------- |
   | A boot / smoke / docs-renders check             | `e2e/maestro/flows/00-smoke/` |
   | Login, refresh, logout, role transitions        | `e2e/maestro/flows/auth/` |
   | SPK list, create, edit, process, additional UJ  | `e2e/maestro/flows/work-orders/` |
   | Master Data CRUD or sidebar navigation          | `e2e/maestro/flows/master-data/` |
   | Print / reprint / QR redeem                     | `e2e/maestro/flows/print/` |

3. **Check for an existing flow first.** Two flows in the same area should
   never assert the same AC. Prefer extending an existing flow over creating
   a near-duplicate.
4. **Use helpers.** Open the right helper file (`helpers/open-login.yaml`,
   `helpers/open-ongoing.yaml`) via `runFlow:` instead of repeating setup.
5. **Write the flow.** Copy the template below into the right directory.
   Name files in kebab-case, descriptive of the scenario, not the AC number.

   ```yaml
   appId: "http://localhost:3000"
   name: "AC-XX.YY — <one-line scenario in English>"
   tags:
     - <area>           # auth | work-orders | master-data | print | smoke
     - ac-XX
   ---
   # Why this flow exists, in two sentences. Mention which AC behaviours
   # it proves and which it deliberately does not cover.
   - runFlow: ../../helpers/<setup>.yaml
   - tapOn: "<visible label>"
   - assertVisible: "<expected outcome>"
   ```

6. **Run it.** Start the dev server in another terminal, then:

   ```bash
   bun run dev                                # terminal 1
   bun run e2e:flow e2e/maestro/flows/<area>/<file>.yaml   # terminal 2
   ```

   If the Maestro MCP is connected, run the flow through the MCP and paste
   the result. Never claim a flow passes without running it.

7. **Update the AC-coverage table** in `docs/E2E_TESTING.md` — add the new
   `AC-XX.YY` to the right row (or add a row if the area is new).

8. **Commit.** Stage the new flow plus the docs update in the same commit.
   Conventional commit type: `test(e2e): <one-line>`.

## What NOT to do

- **Do not** mock the API. Maestro hits the real dev server. Seed data via
  `bun run db:seed` instead.
- **Do not** paraphrase UI copy. Match the exact Bahasa Indonesia strings the
  placeholder renders (e.g. `"Buat SPK (+)"`). If you find a mismatch between
  the placeholder and the textual design, fix the placeholder first.
- **Do not** add `sleep`s or `extendedWaitUntil` loops to mask flakiness.
  Raise the per-assertion `timeout:` instead, and only if a real network call
  justifies it.
- **Do not** wire credentials, JWTs, or env vars into a flow. Sprint-0 uses
  role-named navigation links; later sprints will drive the login form.
- **Do not** add a flow to CI. CI integration is a Tech-Lead deliverable; the
  developer's job is to make sure it passes locally before requesting review.

## Definition of done

- New `.yaml` file lives under the correct `flows/<area>/` directory.
- The flow has `appId`, `name`, `tags`, and at least one `assertVisible:`.
- The flow runs green locally (`bun run e2e:flow <path>`).
- `docs/E2E_TESTING.md` AC-coverage table lists the new AC.
- The pre-PR checklist (`docs/CODE_REVIEW_CHECKLIST.md` § E2E) is satisfied.
