# Development Scenario Guide

## Terral: Logistic Mine App

**Version:** 1.2.0  
**Date:** 2026-05-13  
**Author:** Tech Lead  
**Status:** Active

Concrete walk-throughs for Day 1 setup and for picking up a pre-assigned card under the 5-day-sprint cadence.

---

## 1. Day 1 Setup

Windows: set up WSL 2 first. Clone under `~/` inside WSL, not under `/mnt/c/`.

```bash
cd ~
git clone git@github.com:PT-Perkasa-Pilar-Utama/terral.git
cd terral
bash scripts/setup-dev.sh    # installs, seeds, starts postgres + redis
bun run dev                   # http://localhost:3000
bun run test
```

Log in with `Admin1 / Admin123!`.

Reading order:

1. [GLOSSARY.md](GLOSSARY.md).
2. [docs/business/user-story.md](business/user-story.md) and [sprint-breakdown.md](business/sprint-breakdown.md).
3. [technical-specs/\_index.md](technical-specs/_index.md).
4. [CODING_STANDARD.md](CODING_STANDARD.md).
5. [TASK_BREAKDOWN.md](TASK_BREAKDOWN.md).

## 2. Work-Split Model

Cards in [TASK_BREAKDOWN.md](TASK_BREAKDOWN.md) are pre-assigned at sprint planning. Developers do not pull from a backlog.

Sprint 0 ships:

- Every DB table and a first Drizzle migration.
- Every API endpoint as a scaffold with a hardcoded JSON response that matches `docs/api-specs/`.
- Every frontend page as a placeholder that shows the page name and links to the other pages the current role can reach.

From Sprint 1 onward, backend and frontend work in parallel on the same contract.

## 3. Sprint Rhythm (5 working days)

| Day     | Activity                                                            |
| ------- | ------------------------------------------------------------------- |
| Mon     | Sprint planning. Tech Lead confirms pre-assignments.                |
| Mon-Thu | Daily standup (10 minutes). PRs open and merge into `dev`.          |
| Thu PM  | Tech Lead promotes `dev -> test` and runs the Test deploy workflow. |
| Fri AM  | QA against Test environment.                                        |
| Fri PM  | Sprint Review + Retro.                                              |

Scope that does not fit rolls to the next sprint without re-sizing.

## 4. Picking Up a Backend Card

Example: `BE-S1-08` - Implement real `POST /work-orders`.

```bash
git checkout dev
git pull origin dev
git checkout -b feature/BE-S1-08-create-work-order
```

Read the relevant sections:

- [api-specs/03-work-orders.md](api-specs/03-work-orders.md) `POST /work-orders`.
- [technical-specs/06-data-model.md](technical-specs/06-data-model.md) `WORK_ORDERS`.
- [technical-specs/05-module-definitions.md §5.8.1](technical-specs/05-module-definitions.md) and §5.8.3.
- AC-01.01 to AC-01.11, AC-01.12, AC-01.17 to AC-01.21, AC-03.01, AC-03.04.

Swap the scaffold for real logic. Keep the HTTP contract stable.

### Test first

```typescript
import { describe, it, expect, beforeEach, mock } from "bun:test";

const mockFindFirst = mock((): Promise<unknown> => Promise.resolve(undefined));
mock.module("../../db/client", () => ({
  sql: mock(() => Promise.resolve([])),
  db: {
    query: { workOrders: { findFirst: mockFindFirst } },
    transaction: (fn: any) => fn({}),
  },
}));

const { createWorkOrderService } = await import("./create.service");

describe("createWorkOrderService", () => {
  beforeEach(() => mockFindFirst.mockReset());

  it("rejects duplicate delivery_note_number", async () => {
    mockFindFirst.mockResolvedValueOnce({ id: "existing" });
    expect(createWorkOrderService(validInput, "user-uuid")).rejects.toHaveProperty(
      "code",
      "DUPLICATE_DELIVERY_NOTE_NUMBER",
    );
  });
});
```

### Implement in order

Open `src/modules/work-orders/create/`. The endpoint folder holds four files:

1. `create.schema.ts`: request + response Zod schemas (compose on top of entity schemas in `../work-orders.schema.ts` and enums from `@terral/shared`). The OpenAPI metadata is JSDoc on the `route.ts` file — see step 5.
2. `create.service.ts`: uniqueness asserts, travel-allowance resolution, counter allocation, voucher issuance, audit write. All inside a single `db.transaction()`. Uses repository methods from `../work-orders.repository.ts`. Returns the full `{ success: true, data }` envelope.
3. `create.handler.ts`: `req.json()` plus `safeParse`, `createWorkOrderService` call, `NextResponse.json(envelope)`. Already correct from the scaffold; only tighten the validation.
4. `create.test.ts`: Arrange-Act-Assert, mock `../../../db/client`, cover every error condition.
5. Update the JSDoc above `export const POST = withRbac(...)` in `src/app/api/v1/work-orders/route.ts` if the request/response type names changed. Then run `bun run openapi:generate` (or rely on `bun run build`) and commit `public/openapi.json`.

Leave `work-orders.route.ts` unchanged: it already exports `createWorkOrder` wrapped with `withRbac(["fieldman_1", "super_admin"], createWorkOrderHandler)`. Keep the HTTP shape identical so the frontend does not need changes.

### Verify and commit

```bash
bun run type-check && bun run test && bun run lint && bun run fmt && bun run build
git add src/modules/work-orders/ src/app/api/v1/work-orders/
git commit -m "feat(work-orders): implement real create with uniqueness and voucher [BE-S1-08]"
git push -u origin HEAD
gh pr create --base dev --fill
```

Request Tech Lead review. PR description lists the Task ID, the User Story, the Sprint, the AC ids, and any contract deviation.

## 5. Picking Up a Frontend Card

Example: `FE-S1-12` - Wire `"Simpan"` draft and `"Kirim"` submit on `"Create SPK"`.

Read:

- [business/textual-design-fieldman-1.md](business/textual-design-fieldman-1.md) Create SPK Page.
- AC-01.03 to AC-01.11, AC-01.14, AC-04.05.
- [technical-specs/05-module-definitions.md §5.6](technical-specs/05-module-definitions.md) and [CODING_STANDARD.md §11](CODING_STANDARD.md).

Feature folder:

```
src/features/work-orders/
  create-spk.api.ts
  create-spk.presenter.ts
  create-spk.view.tsx
```

Presenter notes:

- `readDraft(...)` on mount to prefill the form.
- `"Simpan"` click: `saveDraft(..., form.getValues())`, toast `"SPK berhasil disimpan. Lanjut Kirim SPK"`, activate `"Kirim"`.
- `"Kirim"` click: `apiClient.post("/work-orders", ...)`. On success: `clearDraft(...)`, toast `"SPK berhasil dikirim"`, activate `"Cetak"`, reveal `"Kembali"`.

Verify and commit with `feat(work-orders): wire Simpan draft and Kirim submit [FE-S1-12]`.

## 6. Tech Lead: Reviewing a PR

Tech Lead is the sole reviewer. The developer self-review against [CODE_REVIEW_CHECKLIST.md](CODE_REVIEW_CHECKLIST.md) precedes the review request.

Review pass:

1. PR description contains Task ID, User Story, Sprint, AC ids.
2. Target branch is `dev` for normal work.
3. No single file exceeds 300 lines.
4. Every checklist item in [CODE_REVIEW_CHECKLIST.md](CODE_REVIEW_CHECKLIST.md) applicable to the PR passes.
5. API shape matches `docs/api-specs/`. Scaffold-to-real PRs keep the contract unchanged unless the PR body calls out a deviation.
6. Tests mock at `../../db/client` only.
7. Audit writes exist for every mutation.

## 7. Tech Lead: Promoting and Releasing

### 7.1 dev to test

```bash
git checkout test
git pull
git merge --ff-only origin/dev
git push origin test
```

Then run `Actions -> Deploy -> Run workflow -> environment=test, tag=test`. Verify:

```bash
curl -sf https://test.terral.devoutsys.com/api/v1/health | jq .
```

### 7.2 test to main (release)

```bash
git checkout main
git pull
git merge --ff-only origin/test
git push origin main
git tag v1.1.0
git push origin v1.1.0
gh release create v1.1.0 --title "v1.1.0" --notes "..."
```

The release event builds `:<semver>` and `:latest`. Tech Lead follows [DEPLOYMENT_PLAN.md §5.3](DEPLOYMENT_PLAN.md) to roll the image on `prod-app`.
