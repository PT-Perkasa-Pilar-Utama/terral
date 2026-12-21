---
name: add-drizzle-migration
description: Use when adding or changing a database table or column. Covers schema file conventions, the one-generate-per-PR rule, and the rebase-before-generate protocol.
---

# Skill: add-drizzle-migration

## When to Use

You are adding a new table, a new column, a constraint, or an index. All DB schema in Sprint 0 is pre-seeded by the Tech Lead (TL-16). After Sprint 0 any schema change is handled through this skill.

## The One Rule That Matters

**Do not run `bun run db:generate` at the start of your branch.** Run it exactly once, after rebasing on the target branch, right before marking the PR ready for review.

Why: two branches that both generate produce the same sequence number (`0005_*.sql` twice). The second merge conflicts.

## Steps

1. **Branch off the target branch** (usually `dev`).

   ```bash
   git checkout dev
   git pull
   git checkout -b feature/<task-id>-<description>
   ```

2. **Edit the Drizzle schema only.** Files live under `src/db/schema/`. English `snake_case` for columns; plural for table objects.

   ```typescript
   // src/db/schema/work-orders.ts
   import { pgTable, uuid, varchar, date, timestamp, numeric, boolean } from "drizzle-orm/pg-core";

   export const workOrders = pgTable("work_orders", {
     id: uuid("id").primaryKey().defaultRandom(),
     workOrderNumber: varchar("work_order_number", { length: 20 }).notNull(),
     displayNumber: varchar("display_number", { length: 40 }),
     orderDate: date("order_date").notNull(),
     orderType: varchar("order_type", { length: 30 }).notNull(),
     createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
     updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
   });
   ```

   Remember:
   - Calendar dates use `date`, not `timestamp`.
   - Mutable tables have `created_at` and `updated_at` (both `timestamptz NOT NULL DEFAULT now()`).
   - Foreign keys: `.references(() => <otherTable>.id)`.
   - Unique constraints: `.unique()` inline or `uniqueIndex("ix_name").on(...)`.
   - Partial unique: use a `WHERE` predicate.

3. **Implement the feature.** Repositories, services, tests, handlers. Do not run `bun run db:generate` yet.

4. **Rebase on the target branch right before opening the PR:**

   ```bash
   git fetch origin
   git rebase origin/dev
   ```

5. **Generate. Exactly once.**

   ```bash
   bun run db:generate
   ```

   Drizzle writes `src/db/migrations/NNNN_<descriptive>.sql`. Rename the suffix if Drizzle picked a meaningless name; the sequence number stays.

6. **Apply locally:**

   ```bash
   bun run db:migrate
   docker compose exec db psql -U terral_user -d terral_dev -c "\d+ work_orders"
   ```

7. **Stage and commit:**

   ```bash
   git add src/db/schema/ src/db/migrations/ src/db/meta/_journal.json
   git commit -m "feat(db): add work_orders table unique indexes [DB-S1-04]"
   ```

8. **Final verification:**

   ```bash
   bun run type-check && bun run test && bun run lint && bun run fmt && bun run build
   ```

9. **Open the PR.** Call out the new migration file in the description.

## Conflict Recovery

Another PR with a schema change merged while yours was open.

```bash
git fetch origin
git rebase origin/dev
# Resolve conflicts in other schema files and in _journal.json.
# Delete your local NNNN_*.sql if it collides.
rm src/db/migrations/0005_your_file.sql
bun run db:generate
bun run db:migrate
git add -A
git rebase --continue
git push --force-with-lease
```

For anything beyond a clean rebase, open a `Migration Conflict` issue from `.github/ISSUE_TEMPLATE/migration_conflict.yml` and ping the Tech Lead.

## Checklist Before Done

- [ ] Only schema files are edited.
- [ ] Migration generated after rebasing.
- [ ] File name is descriptive.
- [ ] `_journal.json` updated.
- [ ] `bun run db:migrate` applies cleanly on a fresh DB (`bash scripts/reset-db.sh fresh`).
- [ ] New tables carry `id`, `created_at`, `updated_at` (when mutable).
- [ ] Foreign keys declared. Indexes on frequent `WHERE` / `ORDER BY` columns.
- [ ] Business-invariant unique constraints in place.
- [ ] No manual SQL was run against the DB.

## Anti-patterns

- Running `bun run db:generate` at the start of the branch.
- Editing a generated SQL file instead of regenerating.
- Running `ALTER TABLE` by hand.
- Renaming a merged migration.
