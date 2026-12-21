---
name: developer-pre-pr-checklist
description: Use before opening a pull request. Self-review, run verification commands, walk through CODE_REVIEW_CHECKLIST. Terral Tech Lead is the sole reviewer.
---

# Skill: developer-pre-pr-checklist

## When to Use

You finished implementing a pre-assigned card and are about to open a PR against `dev`. Run this skill before requesting the Tech Lead's review.

## Steps

### 1. Verification commands

Run in order. Stop at the first failure.

```bash
bun run type-check
bun run lint
bun run fmt
bun run test
bun run build      # implicitly runs `openapi:generate` first
```

Fix any new warnings you introduced (new `bun lint` findings, new `noUncheckedIndexedAccess` complaints).

If you touched any `src/app/api/v1/**/route.ts`, any `<endpoint>.schema.ts`, or any entity schema referenced from JSDoc, the build will have regenerated `public/openapi.json`. Inspect and **stage** the diff:

```bash
git diff public/openapi.json
git add public/openapi.json
```

A drifted `public/openapi.json` is a frequent review reject — reviewers rely on it to see the contract change.

### 2. Self-review the diff

```bash
git diff --stat origin/dev..HEAD
git diff origin/dev..HEAD
```

For every hunk:

- [ ] No `console.log` / `console.debug`.
- [ ] No commented-out code without rationale.
- [ ] No `// TODO` except the deferred-FK pattern `// TODO(<TASK-ID>): ... blocked on <TASK-ID>`.
- [ ] No `any`, `as`, `!` introduced.
- [ ] No new file exceeds 300 lines.
- [ ] No `.env`, `*.pem`, `bun.lock` changes for unrelated packages, or build output staged.

### 3. Walk CODE_REVIEW_CHECKLIST.md

Open [`docs/CODE_REVIEW_CHECKLIST.md`](../../docs/CODE_REVIEW_CHECKLIST.md). Go section by section. Every checkbox applicable to your PR must pass. If an item is uncertain, fix first or document the exception in the PR description.

### 4. Confirm AC coverage

Open the story's AC file (`docs/business/acceptance-criteria-breakdown/acceptance-criteria-sprint-<n>.md`) and the task card in [`docs/TASK_BREAKDOWN.md`](../../docs/TASK_BREAKDOWN.md).

- Backend: every AC listed in the PR has a test in `*.test.ts`.
- Frontend: every AC listed in the PR has been exercised locally on `http://localhost:3000`.
- E2E: if the PR adds or changes UI navigation tied to an AC, run the matching Maestro flow:

  ```bash
  bun run dev                                                    # terminal 1
  bun run e2e:flow e2e/maestro/flows/<area>/<file>.yaml          # terminal 2
  ```

  If no flow exists yet, run the `add-maestro-flow` skill before opening the PR. Update the AC-coverage table in `docs/E2E_TESTING.md`.

### 5. Scaffold-to-real PRs

If the card is a scaffold replacement:

- [ ] The public HTTP contract (path, method, response shape) is unchanged.
- [ ] Any deviation from `docs/api-specs/` is called out in the PR description.
- [ ] Frontend integrations are not broken by the change.

### 6. Commit history

```bash
git log --oneline origin/dev..HEAD
```

- [ ] Conventional Commits format.
- [ ] No merge commits. Rebase instead.
- [ ] No `Co-Authored-By` trailers.

### 7. PR description

Use the template. Include:

- Task ID (from `TASK_BREAKDOWN.md`).
- User story (e.g. `US-01`).
- Sprint.
- AC ids covered.
- Target branch (`dev` for normal work).
- What / Why / How to test.
- Screenshots for visible UI changes.

### 8. Push and open the PR

```bash
git push -u origin HEAD
gh pr create --base dev --fill
```

Mark as draft while CI runs. Convert to Ready only after CI is green.

## Final Checklist

- [ ] `bun run type-check`, `bun run lint`, `bun run fmt`, `bun run test`, `bun run build` all pass.
- [ ] Self-review complete. `CODE_REVIEW_CHECKLIST.md` walked.
- [ ] AC coverage verified.
- [ ] Scaffold contract preserved (if applicable).
- [ ] PR description complete.
- [ ] Target branch is `dev`.
- [ ] No stray files staged.

The Tech Lead is the sole reviewer. Ping them only after this checklist is green.
