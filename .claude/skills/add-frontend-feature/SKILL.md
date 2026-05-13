---
name: add-frontend-feature
description: Use when building a new page or feature in src/features. Covers the MVP pattern (api.ts, presenter.ts, view.tsx), Next.js App Router page wiring, React Hook Form + Zod integration, Bahasa Indonesia UI copy, and the "Simpan"-to-localStorage draft pattern.
---

# Skill: add-frontend-feature

## When to Use

You are building or extending a page under `src/app/(app)/...` or `src/app/(auth)/...`. Examples: `"Create SPK"` form, `"Edit SPK"` form, `"Proses SPK"` flow, Audit Trail page, Master Data CRUD pages.

## Steps

1. **Create the feature folder** under `src/features/<feature>/`:

   ```
   features/<feature>/
     <feature>.api.ts
     <feature>.presenter.ts
     <feature>.view.tsx
   ```

   Break into sub-features (`create-work-order.view.tsx`, `edit-work-order.view.tsx`, `view-work-order.view.tsx`) when a single file would exceed 300 lines. Sub-feature filenames mirror the backend endpoint folder name (e.g. `src/modules/work-orders/create/` → `create-work-order.*`).

2. **Write the API module** (`<feature>.api.ts`). Uses `apiClient` from `@/lib/api-client`. Never uses raw `fetch`. Returns a typed `{ ok: true, data } | { ok: false, error }` shape.

   ```typescript
   import { apiClient } from "@/lib/api-client";
   import type { CreateWorkOrderInput, WorkOrder } from "@terral/shared";

   export const createWorkOrderApi = {
     async create(input: CreateWorkOrderInput) {
       return apiClient.post<WorkOrder>("/work-orders", input);
     },
   };
   ```

3. **Write the presenter hook** (`<feature>.presenter.ts`). Holds state, effects, event handlers. For forms, use React Hook Form with a Zod resolver sourced from `@terral/shared`. Uses `lib/local-draft` for the `"Simpan"` draft pattern.

   ```typescript
   import { useForm } from "react-hook-form";
   import { zodResolver } from "@hookform/resolvers/zod";
   import { createWorkOrderRequestSchema } from "@/modules/work-orders/create/create.schema";
   import { saveDraft, readDraft, clearDraft } from "@/lib/local-draft";
   import { createWorkOrderApi } from "./create-work-order.api";
   import { useAuth } from "@/hooks/use-auth";

   export function useCreateSpkPresenter() {
     const { user } = useAuth();
     const draftKey = `terral:draft:work-orders:create:${user.id}`;
     const form = useForm({
       resolver: zodResolver(createWorkOrderInputSchema),
       defaultValues: readDraft(draftKey) ?? {},
     });
     const [isSubmitting, setIsSubmitting] = useState(false);
     const [serverError, setServerError] = useState<string | null>(null);

     function handleSimpan() {
       saveDraft(draftKey, form.getValues());
       toast.success("SPK berhasil disimpan. Lanjut Kirim SPK");
     }

     async function handleKirim() {
       setIsSubmitting(true);
       setServerError(null);
       const result = await createWorkOrderApi.create(form.getValues());
       setIsSubmitting(false);
       if (!result.ok) {
         setServerError(result.error.message);
         return;
       }
       clearDraft(draftKey);
       toast.success("SPK berhasil dikirim");
     }

     return { form, isSubmitting, serverError, handleSimpan, handleKirim };
   }
   ```

4. **Write the view** (`<feature>.view.tsx`). JSX only. Consumes the presenter hook. All user-facing strings in Bahasa Indonesia.

   ```typescript
   export function CreateSpkView() {
     const { form, isSubmitting, serverError, handleSimpan, handleKirim } = useCreateSpkPresenter();
     return (
       <form>
         <label htmlFor="delivery_note_number">No. Surat Jalan</label>
         <input id="delivery_note_number" {...form.register("delivery_note_number")} />
         {form.formState.errors.delivery_note_number && (
           <p className="text-red-600">{form.formState.errors.delivery_note_number.message}</p>
         )}
         {serverError && <p className="text-red-600">{serverError}</p>}
         <button type="button" onClick={handleSimpan}>Simpan</button>
         <button type="button" onClick={handleKirim} disabled={!form.formState.isValid || isSubmitting}>Kirim</button>
       </form>
     );
   }
   ```

5. **Wire the page into App Router** (`src/app/(app)/<path>/page.tsx`):

   ```typescript
   import { CreateWorkOrderView } from "@/features/work-orders/create-work-order.view";
   export default function Page() {
     return <CreateWorkOrderView />;
   }
   ```

6. **Apply role guards.** Pages under the `(app)` group enforce authentication via the layout. For role-scoped pages, wrap in `<RoleGuard roles={["super_admin"]}>`.

7. **Wrap in `<ErrorBoundary>`.** Each top-level feature wrapped independently.

8. **Check copy against the textual design.** `docs/business/textual-design-fieldman-1.md`, `textual-design-fieldman-2.md`, `textual-design-superadmin.md` dictate the Bahasa Indonesia copy and the button state transitions.

## Checklist Before Done

- [ ] View file contains only JSX. No `fetch`, no Zod parsing, no business logic.
- [ ] Presenter exported as `useXxxPresenter()`, consumed by the view.
- [ ] API calls go through `@/lib/api-client`.
- [ ] Forms use React Hook Form + Zod schema from `@terral/shared`.
- [ ] `"Simpan"` calls `saveDraft(...)`. `"Kirim"` calls the API and `clearDraft(...)` on success.
- [ ] Logout (handled at the app shell) calls `clearAllDraftsFor(user.id)`.
- [ ] Attachments are uploaded on file select, not written to `localStorage`.
- [ ] All user-facing strings in Bahasa Indonesia.
- [ ] Dates formatted with `id-ID` locale.
- [ ] Currency rendered as `Rp 500.000`.
- [ ] Icon-only buttons have `aria-label`.
- [ ] Disabled buttons have a tooltip explaining why.
- [ ] Top-level route wrapped in `<ErrorBoundary>`.
- [ ] `bun run type-check && bun run lint && bun run fmt && bun test && bun run build` pass (or `bun run complete-check`).

## Textual Design Anchors

| Feature                                  | Source                                                                |
| ---------------------------------------- | --------------------------------------------------------------------- |
| Create SPK form                          | `docs/business/textual-design-fieldman-1.md` "Create SPK Page"        |
| Ongoing list (Fieldman 1)                | `docs/business/textual-design-fieldman-1.md` "Ongoing"                |
| View SPK (any role)                      | `docs/business/textual-design-fieldman-1.md` "View SPK Page"          |
| Proses SPK (Fieldman 2)                  | `docs/business/textual-design-fieldman-2.md`                          |
| Penambahan Uang Jalan (Super Admin)      | `docs/business/textual-design-superadmin.md` "Penambahan Uang Jalan"  |
| Audit Trail                              | `docs/business/textual-design-superadmin.md` "Audit Trail"            |
