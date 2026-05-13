---
name: add-api-endpoint
description: Use when creating or replacing a REST endpoint under src/app/api/v1. Each endpoint lives in its own folder inside src/modules/<service>/<endpoint>/ with four files (handler, service, schema, test), registered in the OpenAPI registry and wrapped with withRbac in the module-root route file.
---

# Skill: add-api-endpoint

## When to Use

You are replacing a Tech Lead scaffold with real logic, or adding a new endpoint that did not exist in Sprint 0.

## Module Shape

Every module has three shared files at its root and one folder per HTTP endpoint.

```
src/modules/<service>/
  <service>.route.ts           # withRbac-wrapped handlers, consumed by app/api/v1/.../route.ts
  <service>.repository.ts      # all Drizzle queries for the module (shared across endpoints)
  <service>.schema.ts          # shared base entity schema + module-local enums

  <endpoint>/
    <endpoint>.handler.ts      # Next.js route-handler body
    <endpoint>.service.ts      # business logic for this endpoint
    <endpoint>.schema.ts       # request + response Zod + OpenAPI operation descriptor
    <endpoint>.test.ts         # unit tests (mock db/client)
```

## Steps

1. **Read the contract.** `docs/api-specs/<NN>-<service>.md` for the endpoint plus the matching section of `docs/technical-specs/06-data-model.md`. Note the path, method, fields, errors, and HTTP codes. Do not deviate without calling it out in the PR description.

2. **Locate the endpoint folder.** For scaffold-to-real work, the folder already exists under `src/modules/<service>/<endpoint>/`. For a net-new endpoint, create it.

3. **Write `<endpoint>.schema.ts`.** Request schema, response schema, and the OpenAPI operation descriptor. Compose on top of the module-root `<service>.schema.ts` and cross-cutting enums from `@terral/shared`.

   ```typescript
   import { z } from "zod";
   import { workOrderSchema } from "../work-orders.schema";
   import { orderTypeSchema, vehicleTypeSchema } from "@terral/shared";

   export const createWorkOrderRequestSchema = z.object({
     order_date: z.string().date(),
     order_type: orderTypeSchema,
     // ...
   }).refine(/* ... */);

   export type CreateWorkOrderInput = z.infer<typeof createWorkOrderRequestSchema>;

   export const createWorkOrderResponseSchema = z.object({
     success: z.literal(true),
     data: workOrderSchema,
   });

   export const createWorkOrderOperation = {
     method: "post" as const,
     path: "/work-orders",
     tags: ["Work Orders"],
     summary: "Create a work order (Kirim from Fieldman 1)",
     request: {
       body: {
         required: true,
         content: { "application/json": { schema: createWorkOrderRequestSchema } },
       },
     },
     responses: {
       201: {
         description: "Created",
         content: { "application/json": { schema: createWorkOrderResponseSchema } },
       },
       400: { description: "Validation error" },
       409: { description: "Duplicate delivery note or order number" },
       422: { description: "Travel allowance mapping missing" },
     },
   };
   ```

4. **Register the operation in the OpenAPI generator.** `src/lib/openapi.ts` imports every endpoint's operation and registers it.

   ```typescript
   // src/lib/openapi.ts
   import { createWorkOrderOperation } from "@/modules/work-orders/create/create.schema";
   registry.registerPath(createWorkOrderOperation);
   ```

5. **Add any new Drizzle queries to `<service>.repository.ts`** (module root). Reuse existing queries whenever possible. Every method accepts an optional `tx`.

6. **Write `<endpoint>.service.ts`.** Business logic for this endpoint. Calls the repository. Uses `db.transaction()` for multi-table writes. Logs to audit in the same transaction. Throws domain errors from `@/lib/errors`.

   ```typescript
   export async function createWorkOrderService(input: CreateWorkOrderInput, createdBy: string) {
     return await db.transaction(async (tx) => {
       await assertUniqueDeliveryNote(tx, input.delivery_note_number);
       await assertUniqueDeliveryOrder(tx, input.delivery_order_number);
       // ...
       await auditService.log(tx, { ... });
       return row;
     });
   }
   ```

7. **Write `<endpoint>.handler.ts`.** Next.js route-handler body. Parses input, calls the service, shapes the response.

   ```typescript
   import type { NextRequest } from "next/server";
   import type { AuthUser } from "@/middleware/auth";
   import { createWorkOrderRequestSchema } from "./create.schema";
   import { createWorkOrderService } from "./create.service";
   import { jsonOk, jsonError } from "@/lib/http";

   export async function createWorkOrderHandler(req: NextRequest, user: AuthUser): Promise<Response> {
     const body = await req.json().catch(() => null);
     const parsed = createWorkOrderRequestSchema.safeParse(body);
     if (!parsed.success) {
       return jsonError("VALIDATION_ERROR", "Data tidak valid", 400, parsed.error.flatten());
     }
     const row = await createWorkOrderService(parsed.data, user.id);
     return jsonOk(row, 201);
   }
   ```

   Dynamic path params are async in Next.js 15:

   ```typescript
   export async function getWorkOrderHandler(
     req: NextRequest,
     user: AuthUser,
     ctx: { params: Promise<{ id: string }> },
   ): Promise<Response> {
     const { id } = await ctx.params;
     const row = await getWorkOrderService(id);
     return jsonOk(row);
   }
   ```

8. **Wrap with `withRbac` in the module-root `<service>.route.ts`** and export a named handler.

   ```typescript
   import { withRbac } from "@/middleware/rbac";
   import { createWorkOrderHandler } from "./create/create.handler";

   export const createWorkOrder = withRbac(["fieldman_1", "super_admin"], createWorkOrderHandler);
   ```

9. **Wire into the Next.js route file** at `src/app/api/v1/<path>/route.ts`:

   ```typescript
   export { createWorkOrder as POST }
     from "@/modules/work-orders/work-orders.route";
   ```

10. **Write `<endpoint>.test.ts`.** Mock at the deepest dependency only:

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
        mockFindFirst.mockResolvedValueOnce({ id: "existing-uuid" });
        expect(createWorkOrderService(validInput, "user-uuid"))
          .rejects.toHaveProperty("code", "DUPLICATE_DELIVERY_NOTE_NUMBER");
      });
    });
    ```

## Checklist Before Done

- [ ] Endpoint folder has four files (`<endpoint>.handler.ts`, `<endpoint>.service.ts`, `<endpoint>.schema.ts`, `<endpoint>.test.ts`).
- [ ] The OpenAPI operation is registered in `src/lib/openapi.ts`.
- [ ] The module-root `<service>.route.ts` exports the `withRbac`-wrapped handler.
- [ ] The Next.js route file at `app/api/v1/<path>/route.ts` re-exports the correct verb.
- [ ] Response envelope: `{ success: true, data }` or `{ success: false, error }`.
- [ ] All inputs validated with Zod before reaching the service.
- [ ] `auditService.log` called in the service for every write, inside the same `db.transaction()`.
- [ ] Domain errors (`NotFoundError`, `ConflictError`, `InvalidTransitionError`) used, never raw `Error`.
- [ ] Multi-table writes in `db.transaction()`.
- [ ] Pagination applied to list endpoints.
- [ ] Tests mock `../../db/client` only. No `mock.module()` on service or repository.
- [ ] Tests cover the happy path plus every error condition.
- [ ] Public HTTP contract is unchanged, or the deviation is documented in the PR.
- [ ] `bun run type-check && bun test && bun run lint && bun run fmt && bun run build` all pass.

## Error Code Reference

Use the canonical list in `docs/api-specs/01-conventions.md` §Standard Error Codes. Work-order-specific codes:

- `DUPLICATE_DELIVERY_NOTE_NUMBER`
- `DUPLICATE_DELIVERY_ORDER_NUMBER`
- `TRAVEL_ALLOWANCE_MAPPING_MISSING`
- `INVALID_TRANSITION`
- `ATTACHMENT_CATEGORY_MISSING`
- `QR_INVALIDATED`
- `ALREADY_REDEEMED`
- `VOUCHER_NOT_REDEEMABLE`
