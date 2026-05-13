# Code Review Checklist

## Terral: Logistic Mine App

**Version:** 1.1.0  
**Date:** 2026-05-13  
**Author:** Tech Lead  
**Status:** Enforced

---

Every pull request must satisfy this checklist before the Tech Lead approves. Developers run it as self-review before requesting review. When a rule changes, update this file and [`docs/CODING_STANDARD.md`](CODING_STANDARD.md); nowhere else.

## General

- [ ] PR is scoped to a single task or user story. No unrelated changes bundled in.
- [ ] PR description explains what changed, why, and how to test it.
- [ ] Task id, user story, sprint, and AC ids are listed.
- [ ] No commented-out code unless a clear reason is given.
- [ ] Only the deferred-FK exception is used for `// TODO`: `// TODO(<TASK-ID>): ... blocked on <TASK-ID>`.
- [ ] No hardcoded credentials, secrets, URLs, or magic numbers without named constants.
- [ ] Dead imports and unused variables removed.
- [ ] No file exceeds 300 lines. Files past 250 lines are split proactively.
- [ ] No placeholder stubs shipped as complete (apart from the TL API scaffold, which is explicitly marked).
- [ ] No duplicated utilities. Helpers in `lib/` reused instead of re-implemented.
- [ ] CI is green: lint, fmt, type-check, test, build.

## TypeScript

- [ ] No `any`. `unknown` with narrowing when the input type is unknown.
- [ ] No `as` type casts.
- [ ] No `!` non-null assertions.
- [ ] All exported functions have explicit return types.
- [ ] Zod schemas are the source of truth. Types via `z.infer<>`.
- [ ] No `// @ts-ignore` without a justification comment.
- [ ] String literal unions used instead of TypeScript `enum`.
- [ ] `type` for data shapes; `interface` only for extensible contracts.

## Backend (Next.js + Bun)

### Structure

- [ ] Business logic is in the service layer. Handlers contain only validation, auth, and response shaping.
- [ ] All Drizzle queries live in the repository layer. No raw SQL in service or handler.
- [ ] New endpoints follow the endpoint-folder pattern: `src/modules/<service>/<endpoint>/` holds `handler.ts`, `service.ts`, `schema.ts`, `test.ts`. Module root has `<service>.route.ts`, `<service>.repository.ts`, `<service>.schema.ts`.
- [ ] Services and repositories use standalone `export async function`. No classes.
- [ ] No raw `Bun.env` or `process.env` in app code. Use `@/lib/config`. Exceptions: `drizzle.config.ts` and `scripts/*.ts`.

### API Design

- [ ] Endpoint path matches `docs/api-specs/`.
- [ ] HTTP status codes match the table in `01-conventions.md`.
- [ ] Response wraps all payloads in `{ success, data }` or `{ success: false, error }`.
- [ ] All inputs validated with Zod before reaching the service.
- [ ] Pagination applied to list endpoints.
- [ ] No `/send` endpoint or similar. `"Kirim"` maps to the business mutation; `"Simpan"` is client-side only.
- [ ] Deviations from the API spec are called out in the PR description.

### OpenAPI (`next-openapi-gen`)

- [ ] Every `src/app/api/v1/**/route.ts` export has a JSDoc block ending with `@openapi` plus the relevant `@tag`, `@body`, `@response`, and (for authenticated routes) `@auth bearer` tags.
- [ ] `public/openapi.json` is staged in this PR and reflects the endpoint changes. The `paths` map should show the new/changed routes. Run `bun run openapi:generate` if it does not (this is automatic on `bun run build`).
- [ ] The Scalar UI at `/api/v1/docs` lists the new endpoints when the dev server is running.
- [ ] Removed endpoints are also removed from `public/openapi.json`.

### Security

- [ ] New endpoints apply `withRbac(...)` with the correct role list.
- [ ] File upload endpoints enforce MIME type and size limit.
- [ ] Sensitive data (passwords, JWTs, QR tokens, draft contents, presigned URLs) is never logged or returned.
- [ ] SPK status transitions return `422 INVALID_TRANSITION` for disallowed transitions (TSD §5.4).
- [ ] Uniqueness checks on `delivery_note_number` and `delivery_order_number` run on create and on edit.

### Error Handling

- [ ] Domain errors from `lib/errors.ts` used instead of raw `Error`.
- [ ] No empty `catch` blocks or `catch` that only discards the error.
- [ ] All async operations awaited. Fire-and-forget calls carry `.catch(logError)`.
- [ ] Multi-table writes wrapped in `db.transaction()`.

### Audit and Observability

- [ ] Every mutation writes an audit log entry inside the same transaction.
- [ ] Audit entries capture only the changed fields plus `id`.

## Frontend (React + MVP)

### MVP

- [ ] View files contain JSX only. No `fetch`, no business logic, no Zod parsing.
- [ ] Presenters hold state, effects, and event handlers.
- [ ] API calls go through `@/lib/api-client`, not raw `fetch`.
- [ ] Top-level route wrapped in `<ErrorBoundary>`.

### Draft Pattern

- [ ] `"Simpan"` calls `saveDraft(...)` in `@/lib/local-draft`, no API call.
- [ ] `"Kirim"` calls the API and calls `clearDraft(...)` on success.
- [ ] Logout calls `clearAllDraftsFor(user.id)`.
- [ ] Attachments never written to `localStorage`.

### Components

- [ ] One component per file with a default export.
- [ ] Props type explicitly defined and named `{ComponentName}Props`.
- [ ] No prop spreading (`...rest`) outside documented low-level wrappers.
- [ ] Tailwind class names are static. No dynamic interpolation.

### UX and Accessibility

- [ ] Loading states handled (spinner or skeleton).
- [ ] Error states handled and displayed in Bahasa Indonesia.
- [ ] Empty states handled.
- [ ] Icon-only buttons have `aria-label`.
- [ ] Form validation errors inline.
- [ ] Disabled buttons have a `title` or tooltip.

### Localization

- [ ] All user-facing strings in Bahasa Indonesia.
- [ ] Dates in `id-ID` locale.
- [ ] Currency as `Rp 500.000`.

### Role-Based UI

- [ ] UI action buttons and menu items hidden for roles without permission. Server-side RBAC is the source of truth.

## Database

- [ ] Schema change via Drizzle migration, not manual SQL.
- [ ] Migration file named descriptively (`0005_add_voucher_redemptions.sql`).
- [ ] `_journal.json` updated.
- [ ] New tables have `id uuid PRIMARY KEY DEFAULT gen_random_uuid()`, `created_at`, `updated_at` where mutable.
- [ ] Foreign key constraints declared.
- [ ] Indexes added for columns used in frequent `WHERE` or `ORDER BY`.
- [ ] Table and column names are English, `snake_case`, plural (table), singular (column).

### Migration Serialization

- [ ] Did NOT run `bun run db:generate` at the start of the branch.
- [ ] Rebased on the target branch before generating.
- [ ] Ran `bun run db:generate` only once, immediately before marking the PR ready.

## Testing

Backend tests are required. Frontend tests are optional.

- [ ] New business logic has unit tests covering happy path and every error branch.
- [ ] Tests follow Arrange-Act-Assert.
- [ ] Tests are isolated. `mockReset()` in `beforeEach`.
- [ ] One `it` per error condition.
- [ ] Mocking at `../../db/client` only. No `mock.module()` on service or repository.

## E2E (Maestro)

End-to-end flows live in `e2e/maestro/`. They run against the dev server,
not a mocked stack. Authoring guide: `docs/E2E_TESTING.md`.

- [ ] If the PR adds or changes UI navigation tied to an `AC-XX.YY`, a flow under `e2e/maestro/flows/<area>/` covers it (existing flow extended, or new file added via the `add-maestro-flow` skill).
- [ ] New / changed flow runs green locally against `bun run dev` before review is requested.
- [ ] Flow header names every AC covered and tags include the area plus each `ac-XX` group.
- [ ] AC-coverage table in `docs/E2E_TESTING.md` lists the new AC.
- [ ] No mocks, sleeps, or env-injected credentials in flow YAML.

## Git and PR Hygiene

- [ ] Branch name follows `feature/<task-id>-description` or `fix/<task-id>-description`.
- [ ] Commit messages follow Conventional Commits, first line <= 80 chars.
- [ ] No merge commits. Rebase before PR.
- [ ] No `.env`, `*.pem`, or build output staged.
- [ ] `packages/shared` updated when the API contract changes.
- [ ] No `Co-Authored-By` trailers.

## Sprint Governance

- [ ] PR references the pre-assigned task id from `docs/TASK_BREAKDOWN.md`.
- [ ] PR targets the correct branch (`dev` for normal work; `test` only for Tech Lead promotion; `main` only for release PRs).
- [ ] AC coverage verified by tests (BE) or manual walkthrough on the Dev environment (FE).

## Reviewer Sign-off

Only the Tech Lead approves a PR. Developer self-review happens before review is requested. Record:

| Reviewer  | Decision                  | Notes |
| --------- | ------------------------- | ----- |
| Tech Lead | Approve / Request Changes |       |
