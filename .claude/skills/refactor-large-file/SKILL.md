---
name: refactor-large-file
description: Use when splitting a file that exceeds 250 or 300 lines. Covers split heuristics for the endpoint-folder module pattern, the module-root repository, the module-root schema, and dense views.
---

# Skill: refactor-large-file

## When to Use

A file in your PR exceeds 250 lines (warning) or 300 lines (hard limit).

## Principle

One file, one reason to change. Split along the responsibility boundary, not by arbitrary line count.

## Steps by Kind of File

### An endpoint service or handler inside an endpoint folder

Usually the service grows faster than the handler. Split the service into focused submodules inside the same endpoint folder:

```
src/modules/work-orders/process/
  process.handler.ts
  process.service.ts                   # becomes a thin re-export
  process.schema.ts
  process.test.ts
  process-impl/
    volume-calc.ts
    validate-attachments.ts
    transition.ts
    audit.ts
    types.ts
```

`process.service.ts` becomes:

```typescript
export { processWorkOrder } from "./process-impl/transition";
export type * from "./process-impl/types";
```

All callers keep importing `./process.service`. No public surface change.

### The module-root `<service>.repository.ts`

Queries pile up in large modules. Split by entity or by query family:

```
src/modules/work-orders/
  work-orders.repository.ts             # thin re-export
  work-orders-repository-impl/
    work-order.queries.ts               # findById, insert, listByStatus, countByStatus
    work-order-volume.queries.ts        # upsertVolume
    work-order-attachment.queries.ts    # listAttachments, insertAttachment, deleteAttachment
```

`work-orders.repository.ts`:

```typescript
export * from "./work-orders-repository-impl/work-order.queries";
export * from "./work-orders-repository-impl/work-order-volume.queries";
export * from "./work-orders-repository-impl/work-order-attachment.queries";
```

### The module-root `<service>.schema.ts`

If the shared entity schema carries many derived views, split by concern:

```
src/modules/work-orders/
  work-orders.schema.ts                 # re-export barrel
  work-orders-schema-impl/
    entity.ts                           # workOrderSchema (full entity)
    enums.ts                            # module-local enums if any
    views.ts                            # workOrderListItemSchema, workOrderDetailSchema
```

### Frontend presenter

A presenter that composes multiple concerns. Extract focused hooks next to the presenter:

```
src/features/work-orders/
  create-work-order.presenter.ts               # composes the smaller hooks
  create-work-order-impl/
    use-form-state.ts
    use-autocomplete.ts
    use-simpan-kirim.ts
```

### Dense view

Pull subcomponents into sibling files:

```
src/features/work-orders/
  ongoing-list.view.tsx                 # top-level composition
  ongoing-list-impl/
    row.tsx
    action-dropdown.tsx
    filter-bar.tsx
```

## Checklist Before Done

- [ ] No file exceeds 300 lines.
- [ ] The file that was split becomes a thin barrel that re-exports.
- [ ] Public export signatures are unchanged. Callers need no edits.
- [ ] Imports inside `-impl/` are relative.
- [ ] `types.ts` inside `-impl/` holds shared types when multiple submodules need them.
- [ ] `bun run type-check && bun run lint && bun run fmt && bun run test && bun run build` pass (or `bun run complete-check`).

## Anti-patterns

- Splitting for the sake of line count without cohesion.
- Creating a `utils.ts` or `helpers.ts` grab bag.
- Wildcard re-exports (`export *`) from files that expose internals you do not want public.
- Moving shared types out to `packages/shared` just because the file is long. `packages/shared` is for cross-cutting enums and constants, never for per-endpoint or per-module types.
