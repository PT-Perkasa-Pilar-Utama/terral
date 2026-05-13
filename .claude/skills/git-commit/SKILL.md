---
name: git-commit
description: Use after completing a task when all verifications pass. Covers verification commands, explicit file staging, Conventional Commits format, and no Co-Authored-By trailers.
---

# Skill: git-commit

## When to Use

You have completed a pre-assigned task, every verification command passes, and you are ready to commit.

## Steps

1. **Run final verification. All must pass.**

   ```bash
   bun run type-check
   bun test
   bun run lint
   bun run fmt
   bun run build
   ```

   If any fails, stop and fix before committing.

2. **Review what will be staged:**

   ```bash
   git status
   git diff --stat
   ```

3. **Stage the relevant files explicitly.** Do not use `git add -A` blindly.

   ```bash
   git add src/modules/work-orders/
   git add src/db/schema/work-orders.ts
   git add src/db/migrations/0005_add_work_order_indexes.sql
   ```

   Never stage:

   - `.env` files
   - `*.pem` key files
   - `bun.lock` changes for unrelated packages
   - Build output (`.next/`, `dist/`)

4. **Compose the commit message** using Conventional Commits.

   Format: `<type>(<scope>): <subject>`

   | Type       | Use when                                   |
   | ---------- | ------------------------------------------ |
   | `feat`     | New feature or behavior                    |
   | `fix`      | Bug fix                                    |
   | `refactor` | Code change with no behavior change        |
   | `test`     | Adding or fixing tests                     |
   | `docs`     | Documentation only                         |
   | `chore`    | Build config, tooling, dependency updates  |
   | `perf`     | Performance improvement                    |

   Scope: the module or layer changed (`auth`, `work-orders`, `audit`, `documents`, `db`, `ci`, etc.).

   Subject rules:

   - Imperative mood: "add", "fix", "refactor" rather than "added" or "fixing".
   - Max 80 characters on the first line including type, scope, and task id.
   - No trailing period.
   - Reference the pre-assigned task id when applicable: `[BE-S1-08]`.

   Verify length before committing:

   ```bash
   echo -n "feat(work-orders): real create with uniqueness checks [BE-S1-08]" | wc -c
   # must be <= 80
   ```

   The husky `commit-msg` hook enforces this and rejects overlong subjects.

5. **Create the commit.**

   ```bash
   git commit -m "feat(work-orders): implement real create endpoint [BE-S1-08]"
   ```

   For multi-line commits (when the "why" is non-obvious):

   ```bash
   git commit -m "feat(work-orders): add daily-reset counter for work_order_number [BE-S1-06]

   Allocation uses Redis INCR on work-order:counter:YYMMDD with a Postgres
   fallback via the work_order_daily_counters table. Counter resets
   at 00:00 Asia/Jakarta."
   ```

   Never add `Co-Authored-By` trailers. Commits are authored solely by the developer.

6. **Verify:**

   ```bash
   git log --oneline -3
   ```

7. **Report to the user:** commit hash and message.

## Checklist Before Done

- [ ] `bun run type-check` passed
- [ ] `bun test` passed
- [ ] `bun run lint` passed
- [ ] `bun run fmt` passed
- [ ] `bun run build` passed
- [ ] No `.env` files staged
- [ ] No `*.pem` key files staged
- [ ] Commit message follows Conventional Commits
- [ ] Scope matches the affected module
- [ ] Subject in imperative mood
- [ ] Full first line is 80 characters or fewer
- [ ] Task id referenced in subject when applicable

## Examples

Good:

```
feat(work-orders): real create with uniqueness and voucher [BE-S1-08]
fix(auth): handle expired refresh token gracefully [BE-S1-02]
test(work-orders): cover duplicate delivery_note_number [BE-S1-08]
docs(onboarding): update setup steps for Docker dev environment
chore(ci): add healthcheck to the deploy summary
```

Bad:

```
update code
fix bug
WIP
added the thing
```
