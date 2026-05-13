# Terral · End-to-end flows (Maestro.dev)

Sprint-0 e2e suite. Every flow file maps one or more Acceptance Criteria
(`AC-XX.YY`) to a navigable scenario the dev server can serve today. Real
business logic comes in Sprint-1+; the placeholder pages assert the same
endpoint paths and route links the final UI will own, so these flows survive
the rewrite.

Full guide: [`docs/E2E_TESTING.md`](../../docs/E2E_TESTING.md).

## Layout

```
e2e/maestro/
  config.yaml                   # workspace config (flow globs, tag policy)
  helpers/                      # sub-flows reused via `runFlow:`
    open-login.yaml
    open-ongoing.yaml
  flows/
    00-smoke/                   # tagged `smoke`; gate for every other flow
    auth/                       # AC-15, AC-16, AC-13.05..07 login → role
    work-orders/                # AC-01, AC-02, AC-03, AC-05, AC-07, AC-09, AC-13
    master-data/                # US-18 sidebar + sibling navigation
    print/                      # AC-04, AC-12 print routes
```

## Prerequisites

1. **Maestro CLI** (`maestro` on `$PATH`). Install per
   <https://docs.maestro.dev/getting-started/installing-maestro>.
2. **Chrome / Chromium** installed locally — Maestro web mode drives a real
   browser via WebDriver.
3. **Terral dev server running** at `http://localhost:3000`. In another tab:

   ```bash
   docker compose up db redis -d
   bun run db:migrate && bun run db:seed
   bun run dev
   ```

## Run

```bash
# everything (tags excluded: manual)
bun run e2e

# smoke only — fastest signal the server is reachable
bun run e2e:smoke

# a single flow by file
bun run e2e:flow e2e/maestro/flows/auth/login-page-renders.yaml

# include tag
maestro test --include-tags ac-13 e2e/maestro

# headed (visible browser, no headless)
maestro test --no-headless e2e/maestro
```

Output: pass/fail per flow plus screenshots in `~/.maestro/tests/<run-id>/`.

## Maestro MCP

The Maestro MCP (set up in the user's Claude config) exposes flow execution
tools to the agent. If the MCP is connected, the agent should use those tools
to run individual flows and read results back into the chat instead of asking
the user to copy CLI output. The CLI here is the source of truth — the MCP is
a convenience layer.

## Adding a new flow

Use the `add-maestro-flow` skill (`.claude/skills/add-maestro-flow/SKILL.md`)
or copy `flows/auth/login-page-renders.yaml` and follow the conventions in
[`docs/E2E_TESTING.md`](../../docs/E2E_TESTING.md#authoring-a-new-flow).

## CI

Maestro web is not wired into CI yet (TL-20 deliverable). Until then, run
locally before requesting Tech Lead review. The pre-PR checklist lists this.
