---
name: add-shared-schema
description: Use when adding a cross-cutting literal union or constant to packages/shared. Shared is for enums (role, work order status, order type, vehicle type, voucher type, voucher status, attachment category, location type) and small constants only. Request and response schemas do NOT live here.
---

# Skill: add-shared-schema

## When to Use

You are adding or changing a cross-cutting value used by multiple modules, the UI, and possibly future consumers:

- Role codes.
- Enum-like status values (`work_order_status`, voucher status, attachment category).
- Small configuration constants (default limits, format strings).

## When NOT to Use

Anything module-specific goes in the owning module:

- Request or response Zod schemas for an endpoint. Those live in `src/modules/<service>/<endpoint>/<endpoint>.schema.ts`. Use [add-api-endpoint](../add-api-endpoint/SKILL.md).
- The full entity shape used inside one module (e.g. `workOrderSchema`). That lives in `src/modules/<service>/<service>.schema.ts`.
- Drizzle schemas. Those live in `src/db/schema/`.
- Domain error classes. Those live in `src/lib/errors.ts`.

## File Layout

```
packages/shared/src/
  role.ts
  work-order-status.ts
  order-type.ts
  vehicle-type.ts
  voucher.ts             # voucher type + voucher status
  attachment-category.ts
  location-type.ts
  constants.ts
  index.ts
```

One value per file. The file exports both the Zod schema and the inferred type. `index.ts` re-exports every value.

## Steps

1. **Choose the file.** One new file per value. No grab-bag files.

2. **Define the Zod schema and derive the type.**

   ```typescript
   // packages/shared/src/work-order-status.ts
   import { z } from "zod";

   export const workOrderStatusSchema = z.enum(["ongoing", "ready_to_process", "done"]);
   export type WorkOrderStatus = z.infer<typeof workOrderStatusSchema>;
   ```

3. **Re-export from `index.ts`.**

   ```typescript
   // packages/shared/src/index.ts
   export * from "./role";
   export * from "./work-order-status";
   export * from "./order-type";
   export * from "./vehicle-type";
   export * from "./voucher";
   export * from "./attachment-category";
   export * from "./location-type";
   export * from "./constants";
   ```

4. **Run `bun run type-check`** at the repo root. Downstream consumers in `src/` must still compile.

5. **Write a small test when a refinement is present.** Most enums need no test.

   ```typescript
   // packages/shared/src/work-order-status.test.ts
   import { describe, it, expect } from "bun:test";
   import { workOrderStatusSchema } from "./work-order-status";

   describe("workOrderStatusSchema", () => {
     it("accepts the three supported statuses", () => {
       expect(workOrderStatusSchema.safeParse("ongoing").success).toBe(true);
       expect(workOrderStatusSchema.safeParse("ready_to_process").success).toBe(true);
       expect(workOrderStatusSchema.safeParse("done").success).toBe(true);
     });
     it("rejects unknown values", () => {
       expect(workOrderStatusSchema.safeParse("archived").success).toBe(false);
     });
   });
   ```

## Checklist Before Done

- [ ] The new value is cross-cutting (used by multiple modules or by the UI).
- [ ] One file per value. Single responsibility.
- [ ] Zod schema exported. TypeScript type derived with `z.infer<>` and exported.
- [ ] Re-exported from `packages/shared/src/index.ts`.
- [ ] Consumers use `import { fooSchema, type Foo } from "@terral/shared";`.
- [ ] `bun run type-check` passes across the workspace.
- [ ] `bun run test` passes.

## Naming

- Schemas: `camelCase` + `Schema` suffix (`workOrderStatusSchema`).
- Types: `PascalCase` (`WorkOrderStatus`).
- Zod enums only. Never TypeScript `enum`.
- Values inside enums are `snake_case` string literals (`"ready_to_process"`).
