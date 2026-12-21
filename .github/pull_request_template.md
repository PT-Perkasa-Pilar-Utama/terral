## Task Reference

- Task ID: <!-- e.g. BE-S1-03 or FE-S2-05 -->
- User Story: <!-- e.g. US-01 -->
- Sprint: <!-- Sprint 1 / 2 / 3 / 4 -->
- AC covered: <!-- e.g. AC-01.01, AC-01.12, AC-01.19 -->

## Target Branch

<!-- Usually `dev`. Mark `test` only for sprint promotion PRs. Mark `main` only for release PRs cut by the Tech Lead. -->

- [ ] dev
- [ ] test (sprint promotion)
- [ ] main (release)

## What Changed

<!-- High-level bullets: what was added, modified, or removed -->

-
-

## Why

<!-- Business or technical reason for this change -->

## How to Test

<!-- Steps a reviewer can follow to verify this works. Reference seed users and sample data when relevant. -->

1.
2.

## Screenshots (frontend changes)

<!-- Before / After. Delete this section if not applicable. -->

---

## Pre-PR Checklist

- [ ] I have read and verified every applicable item in [`docs/CODE_REVIEW_CHECKLIST.md`](../blob/main/docs/CODE_REVIEW_CHECKLIST.md).
- [ ] `bun run type-check`, `bun run test`, `bun run lint`, `bun run fmt` all pass locally.
- [ ] Task card in [`docs/TASK_BREAKDOWN.md`](../blob/main/docs/TASK_BREAKDOWN.md) is in `In Review`.
- [ ] No `.env`, `*.pem`, or other secret files committed.
- [ ] Migration files (if any) were generated after rebasing on the target branch (see [`docs/CODING_STANDARD.md`](../blob/main/docs/CODING_STANDARD.md) §5.2.1).
