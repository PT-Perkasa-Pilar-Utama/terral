---
name: add-audit-log
description: Use when writing or reviewing a backend service method that mutates a domain row. Covers the audit_logs payload shape, the before_state vs after_state diffing rules, the action vocabulary, IP sourcing from X-Forwarded-For, and the atomicity contract (same db.transaction as the parent write). Every mutation endpoint must call auditService.log.
---

# Skill: add-audit-log

## When to Use

You are writing a service method that mutates a domain row. Symptoms:

- The endpoint is a `POST`, `PATCH`, `DELETE`, or a status-transition (`/submit`, `/process`, `/redeem`, `/reprint`, `/additional-travel-allowance`, `/force-logout`).
- The API spec lists the action under [`docs/api-specs/05-audit.md`](../../../docs/api-specs/05-audit.md) (Edit History feed).
- A user story or AC mentions "tercatat di Edit History" (AC-05.07, AC-10.16) or "audit" anywhere.

`GET` endpoints do not write audit. The audit-export endpoint writes its own audit row (`action = audit_export`).

## The Contract (Non-Negotiable)

1. **Same transaction.** `auditService.log(tx, …)` runs inside the same `db.transaction()` as the business write. A failed audit insert rolls back the parent.
2. **Diff fields only.** `before_state` and `after_state` contain _only the fields that changed_ plus `id`. Never log the full row.
3. **`null` semantics.** `before_state` is `null` on `create`. `after_state` is `null` on `delete`.
4. **Append-only.** The app DB role has no `UPDATE` or `DELETE` on `audit_logs`. Never patch a prior audit row.

## audit_logs Shape

Source of truth: [`docs/technical-specs/06-data-model.md` §AUDIT_LOGS](../../../docs/technical-specs/06-data-model.md).

| Field          | Type        | Notes                                                                                            |
| -------------- | ----------- | ------------------------------------------------------------------------------------------------ |
| `id`           | uuid PK     | Default `gen_random_uuid()`.                                                                     |
| `user_id`      | uuid FK     | Actor. From `AuthUser.id` in the handler. `null` only for the public QR `redeem_voucher` action. |
| `module`       | varchar(50) | Service label: `work_orders`, `auth`, `documents`, `master_data`, `audit`, `storage`.            |
| `entity_type`  | varchar(50) | Table name, singular: `work_order`, `voucher`, `user`, `customer`, etc.                          |
| `entity_id`    | uuid        | The row's id, even on `create`.                                                                  |
| `action`       | varchar(50) | See the canonical action vocabulary below.                                                       |
| `before_state` | jsonb       | Changed fields before write + `{ id }`. `null` for `create`.                                     |
| `after_state`  | jsonb       | Changed fields after write + `{ id }`. `null` for `delete`.                                      |
| `ip_address`   | varchar(45) | From `X-Forwarded-For` (first hop) or socket peer. Helper: `ipFromRequest(req)` in `@/lib/http`. |
| `created_at`   | timestamptz | Defaulted server-side.                                                                           |

## Action Vocabulary

These are the only permitted `action` values. Adding a new one requires updating the data model spec and the audit list endpoint's filter enum.

| Action                     | When                                                                   | `before_state`                    | `after_state`                                        |
| -------------------------- | ---------------------------------------------------------------------- | --------------------------------- | ---------------------------------------------------- |
| `create`                   | `POST /work-orders`, any master-data `POST`                            | `null`                            | new row diff                                         |
| `update`                   | Any `PATCH` that changes one or more fields                            | old diff                          | new diff                                             |
| `delete`                   | Any `DELETE` (always soft-delete for master data: `is_active = false`) | old diff                          | `null`                                               |
| `submit`                   | `POST /work-orders/:id/submit` (ongoing → ready_to_process)            | `{ status }`                      | `{ status }`                                         |
| `process`                  | `PATCH /work-orders/:id/process` (ready → done)                        | `{ status }`                      | `{ status, display_number, completed_at, volume_* }` |
| `add_additional_allowance` | `POST /work-orders/:id/additional-travel-allowance`                    | `null`                            | new voucher diff                                     |
| `reprint_voucher`          | `POST /documents/vouchers/:id/reprint` and additional-voucher variant  | `{ status, qr_token }`            | `{ status, qr_token, reprint_count }`                |
| `redeem_voucher`           | `POST /documents/vouchers/:id/redeem` (public — `user_id` is `null`)   | `{ status }`                      | `{ status, redeemed_at }`                            |
| `audit_export`             | `POST /audit/export`                                                   | `null`                            | `{ s3_key, filter }`                                 |
| `import`                   | Master-data Excel import (CLI)                                         | `null` or old                     | new row diff                                         |
| `login`                    | `POST /auth/login` success                                             | `null`                            | `{ jti }`                                            |
| `logout`                   | `POST /auth/logout`                                                    | `{ jti }`                         | `null`                                               |
| `force_logout`             | `POST /master-data/users/:id/force-logout` (Super Admin admin action)  | `{ user_id, invalidated_tokens }` | `null`                                               |

## Steps

1. **Plan the diff.** Before writing code, decide which fields change. For `update`:
   - Compute the row's current state via the repository.
   - Compare to the incoming patch; drop fields whose value is unchanged.
   - Both `before_state` and `after_state` carry only the kept keys, plus `id`.

2. **Source `ip_address`.** In the handler:

   ```typescript
   import { ipFromRequest } from "@/lib/http";
   const ip = ipFromRequest(req);
   ```

   `ipFromRequest` reads the first hop of `X-Forwarded-For` and falls back to the socket peer. Never read `req.headers.get("x-forwarded-for")` directly.

3. **Pass `tx` and the context into the service.** The handler hands the auth user and request to the service:

   ```typescript
   await updateWorkOrderService({
     workOrderId,
     patch: parsed.data,
     actor: user,
     ipAddress: ip,
   });
   ```

4. **Write the audit call inside the parent transaction.** In the service:

   ```typescript
   import { auditService } from "@/modules/audit/audit.service";

   return await db.transaction(async (tx) => {
     const before = await workOrderRepo.findById(tx, workOrderId);
     if (!before) throw new NotFoundError("SPK tidak ditemukan");

     const diff = computeDiff(before, patch); // { destination_location_id: "..." }
     if (Object.keys(diff).length === 0) return before; // No-op; do not write audit.

     const after = await workOrderRepo.update(tx, workOrderId, diff);

     await auditService.log(tx, {
       userId: actor.id,
       module: "work_orders",
       entityType: "work_order",
       entityId: workOrderId,
       action: "update",
       beforeState: { id: workOrderId, ...pick(before, Object.keys(diff)) },
       afterState: { id: workOrderId, ...pick(after, Object.keys(diff)) },
       ipAddress,
     });

     return after;
   });
   ```

   `auditService.log` performs a single `INSERT INTO audit_logs (...)`. It throws on failure, which rolls back the transaction.

5. **Multi-field per-row updates produce one audit row.** Even if `"Edit SPK"` changes five fields in one `"Kirim"`, that is one audit row whose `before_state`/`after_state` carry all five (plus `id`). Do not write one row per field — the Edit History page is grouped per submit (AC-14.01 column headers).

6. **Per-field pencil edits in `"Edit SPK"` still produce one audit row at `"Kirim"` time, not at pencil-confirm time.** Pencil-confirm is a local UI state change; the server sees only the final `PATCH` payload.

7. **Status transitions log the status field only.**

   ```typescript
   await auditService.log(tx, {
     userId: actor.id,
     module: "work_orders",
     entityType: "work_order",
     entityId,
     action: "submit",
     beforeState: { id: entityId, status: "ongoing" },
     afterState: { id: entityId, status: "ready_to_process" },
     ipAddress,
   });
   ```

8. **Voucher reprint logs the superseded id too.** The reprint inserts a fresh row and invalidates the old one (instruction.md item 5). The audit row's `before_state` references the old voucher; an extra `superseded_voucher_id` key in `after_state` lets the audit list link the chain.

9. **The public `redeem_voucher` endpoint passes `userId: null`.** It is reached without a JWT; `ip_address` is the only attribution.

   ```typescript
   await auditService.log(tx, {
     userId: null,
     module: "documents",
     entityType: "voucher",
     entityId: voucherId,
     action: "redeem_voucher",
     beforeState: { id: voucherId, status: "active" },
     afterState: { id: voucherId, status: "redeemed", redeemed_at: new Date() },
     ipAddress,
   });
   ```

10. **Write a test that asserts the audit row.** In `<endpoint>.test.ts`, capture the audit mock and verify both states:

    ```typescript
    const mockAuditLog = mock(() => Promise.resolve());
    mock.module("@/modules/audit/audit.service", () => ({
      auditService: { log: mockAuditLog },
    }));

    // ...

    it("audits an update with only changed fields", async () => {
      await updateWorkOrderService({ ... });
      const args = mockAuditLog.mock.calls[0][1];
      expect(args.action).toBe("update");
      expect(args.beforeState).toEqual({ id: woId, destination_location_id: "loc-a" });
      expect(args.afterState ).toEqual({ id: woId, destination_location_id: "loc-b" });
    });
    ```

## Checklist Before Done

- [ ] `auditService.log(tx, ...)` is called inside the same `db.transaction()` as the domain write.
- [ ] `action` is from the canonical vocabulary table; if you needed a new value, you updated `docs/technical-specs/06-data-model.md` and the audit-list filter.
- [ ] `before_state` is `null` on `create`; `after_state` is `null` on `delete`; both carry only changed fields plus `id` on `update`.
- [ ] No-op updates (empty diff) do **not** write an audit row.
- [ ] `ip_address` comes from `ipFromRequest(req)`. Not from a raw header read.
- [ ] `user_id` is `null` only for the public `redeem_voucher` action; every other action carries the actor.
- [ ] The test mocks `auditService.log` and asserts `action`, `beforeState`, and `afterState`.
- [ ] No `UPDATE` or `DELETE` against `audit_logs` anywhere in the codebase. Append-only.
- [ ] `bun run type-check && bun run lint && bun run fmt && bun run test && bun run build` all pass (or `bun run complete-check`).

## Anti-Patterns

- Logging the entire row in `before_state`/`after_state`. The Edit History page diffs per field; full snapshots make `Field Changed` ambiguous.
- Calling `auditService.log` outside the transaction (separate `await` after the write). A flaky audit insert then leaves the domain write committed.
- Wrapping `auditService.log` in `try / catch`. The whole point is to roll back the parent on audit failure.
- One audit row per field on a multi-field edit. The product expects one row per `"Kirim"` (per AC-14.01 columns).
- Reading `X-Forwarded-For` directly — different proxies use different casing and may stack hops. Use `ipFromRequest`.
- Treating `audit_logs` as a normal table — there is no migration that adds `UPDATE`/`DELETE` privilege; do not request one.

## Related Skills

- `add-api-endpoint` — the parent skill; this one fills in the audit-specific section of that workflow.
- `add-drizzle-migration` — for schema work on `audit_logs` itself (rare; the table is stable).
- `codebase-navigation` — for finding `audit.service.ts` and the audit list/export endpoints.
