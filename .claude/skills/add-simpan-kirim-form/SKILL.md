---
name: add-simpan-kirim-form
description: Use when wiring the "Simpan" (localStorage draft) and "Kirim" (API persist) two-button pattern for a new form. Covers React Hook Form + Zod resolver wiring, draft key naming, defaultValues from readDraft, attachment bypass, toast copy, and logout cleanup. Apply this on every SPK form (Create SPK, Edit SPK, Proses SPK Section II, Penambahan UJ).
---

# Skill: add-simpan-kirim-form

## When to Use

You are adding a form that follows Terral's `"Simpan"` / `"Kirim"` contract — the two-button draft pattern used on every SPK screen. Symptoms that point here:

- The textual design shows both a `"Simpan"` button (gray) and a `"Kirim"` button (red).
- The AC says `"Simpan"` activates after mandatory fields are filled and shows a draft toast.
- The AC says `"Kirim"` activates after `"Simpan"` succeeds and persists to the server.

If only one button exists, or the form posts directly without a draft step, use `add-frontend-feature` instead.

## The Contract (Non-Negotiable)

1. `"Simpan"` **never calls the API**. It serializes the current form state to `localStorage` via `@/lib/local-draft` and toasts success.
2. `"Kirim"` calls the API (`POST` for create, `PATCH` for edit/process) and on success calls `clearDraft(...)` and toasts success.
3. File uploads bypass the draft entirely: attachments upload on file select via multipart, and the server is the source of truth.
4. Logout calls `clearAllDraftsFor(user.id)`.

## Draft Key Format

```
terral:draft:<feature>:<scope>:<user_id>
```

The canonical scopes are documented in [`docs/technical-specs/05-module-definitions.md §5.8`](../../../docs/technical-specs/05-module-definitions.md):

| Form                   | Draft key                                                                 |
| ---------------------- | ------------------------------------------------------------------------- |
| Create SPK             | `terral:draft:work-orders:create:<user_id>`                               |
| Edit SPK               | `terral:draft:work-orders:edit:<work_order_id>:<user_id>`                 |
| Proses SPK Section II  | `terral:draft:work-orders:process:<work_order_id>:section2`               |
| Penambahan UJ Tambahan | `terral:draft:work-orders:additional-allowance:<work_order_id>:<user_id>` |

When inventing a new scope, follow the same pattern. Always include `<user_id>` so a shared workstation does not leak drafts between Fieldmans.

## Steps

1. **Locate the feature folder.** Forms live under `src/features/<feature>/<sub-feature>.{view,presenter,api}.ts`. Pick the sub-feature filename to mirror the backend endpoint folder (e.g. backend `src/modules/work-orders/create/` → frontend `create-work-order.*`).

2. **Reuse the endpoint's request schema.** Import the Zod request schema from the per-endpoint backend schema file. Do not duplicate it.

   ```typescript
   import { createWorkOrderRequestSchema } from "@/modules/work-orders/create/create.schema";
   import type { CreateWorkOrderInput } from "@/modules/work-orders/create/create.schema";
   ```

   Cross-cutting literal unions (`orderType`, `vehicleType`) come from `@terral/shared`. Never declare a duplicate schema in `features/`.

3. **Write the presenter** (`<sub-feature>.presenter.ts`). It owns the form state, the two handlers, and the toast calls. The view file holds no business logic.

   ```typescript
   import { useForm } from "react-hook-form";
   import { zodResolver } from "@hookform/resolvers/zod";
   import { saveDraft, readDraft, clearDraft } from "@/lib/local-draft";
   import { useAuth } from "@/hooks/use-auth";
   import { useToast } from "@/hooks/use-toast";
   import {
     createWorkOrderRequestSchema,
     type CreateWorkOrderInput,
   } from "@/modules/work-orders/create/create.schema";
   import { createWorkOrderApi } from "./create-work-order.api";

   export function useCreateWorkOrderPresenter() {
     const { user } = useAuth();
     const { toast } = useToast();
     const draftKey = `terral:draft:work-orders:create:${user.id}`;

     const form = useForm<CreateWorkOrderInput>({
       resolver: zodResolver(createWorkOrderRequestSchema),
       defaultValues: readDraft<CreateWorkOrderInput>(draftKey) ?? emptyDefaults,
       mode: "onChange",
     });

     const isDirtyAndValid = form.formState.isValid && form.formState.isDirty;
     const [savedOnce, setSavedOnce] = useState(false);
     const [sentOnce, setSentOnce] = useState(false);

     const handleSimpan = form.handleSubmit((values) => {
       saveDraft(draftKey, values);
       setSavedOnce(true);
       toast.success("SPK berhasil disimpan. Lanjut Kirim SPK");
     });

     const handleKirim = form.handleSubmit(async (values) => {
       const result = await createWorkOrderApi(values);
       if (!result.ok) {
         mapApiErrorToFormErrors(result.error, form.setError);
         return;
       }
       clearDraft(draftKey);
       setSentOnce(true);
       toast.success("SPK berhasil dikirim");
       // Reveal "Cetak" and "Kembali"; do not navigate yet.
     });

     return {
       form,
       handleSimpan,
       handleKirim,
       canSimpan: isDirtyAndValid,
       canKirim: savedOnce, // Kirim activates only after a successful Simpan (AC-01.06)
       canCetak: sentOnce, // Cetak activates only after a successful Kirim (AC-01.08)
       canKembali: sentOnce, // Kembali appears only after Kirim (AC-01.09); disabled until Cetak fires (AC-01.10)
     };
   }
   ```

   Notes on the button-state machine:
   - `"Simpan"` is disabled until mandatory fields are valid (AC-01.03).
   - `"Kirim"` is disabled until `"Simpan"` has fired at least once successfully (AC-01.06).
   - `"Cetak"` is disabled until `"Kirim"` has succeeded (AC-01.08, AC-04.05).
   - `"Batal"` disappears after the first `"Simpan"` succeeds (AC-01.05).
   - `"Kembali"` appears after `"Kirim"` (AC-01.09) but stays disabled until `"Cetak"` fires (AC-01.10).

4. **Write the view** (`<sub-feature>.view.tsx`). Consume the presenter; render JSX only.

   ```tsx
   export function CreateWorkOrderView() {
     const { form, handleSimpan, handleKirim, canSimpan, canKirim, canCetak } =
       useCreateWorkOrderPresenter();
     return (
       <form>
         {/* fields */}
         <FooterBar>
           <Button variant="ghost" disabled={!canBatal}>
             Batal
           </Button>
           <Button variant="secondary" disabled={!canSimpan} onClick={handleSimpan}>
             Simpan
           </Button>
           <Button variant="primary" disabled={!canKirim} onClick={handleKirim}>
             Kirim
           </Button>
           <Button variant="ghost" disabled={!canCetak} onClick={handleCetak}>
             Cetak
           </Button>
         </FooterBar>
       </form>
     );
   }
   ```

5. **Attachments bypass the draft.** If the form includes file inputs (Proses SPK Section III), wire them to `POST /api/v1/work-orders/:id/attachments` on `onChange` of the file input. Never serialize a `File` object into `localStorage`. The Section II + Section III pair use two separate draft scopes; only Section II goes into `localStorage`.

6. **Edit forms apply the draft on top of server data.** For `"Edit SPK"`:

   ```typescript
   const { data: serverWorkOrder } = useWorkOrder(workOrderId);
   const draft = readDraft<EditWorkOrderInput>(draftKey);
   const form = useForm({
     resolver: zodResolver(editWorkOrderRequestSchema),
     defaultValues: { ...serverWorkOrder, ...draft }, // draft wins
     values: { ...serverWorkOrder, ...draft }, // re-applies when server data refreshes
   });
   ```

7. **Logout cleanup** is centralized. Confirm `useAuth().logout` calls `clearAllDraftsFor(user.id)` before navigating to `/login`. If you are wiring auth for the first time, that lives in `add-frontend-feature`'s step on the auth context.

## Toast Copy (Bahasa Indonesia)

These strings are authored verbatim by the product owner. Use them exactly.

| Trigger                                    | Toast text                                  | AC reference       |
| ------------------------------------------ | ------------------------------------------- | ------------------ |
| Create SPK — Simpan success                | `"SPK berhasil disimpan. Lanjut Kirim SPK"` | AC-01.04           |
| Create SPK — Kirim success                 | `"SPK berhasil dikirim"`                    | AC-01.07           |
| Edit SPK — Simpan success                  | `"Perubahan SPK berhasil disimpan"`         | AC-07.08, AC-10.12 |
| Edit SPK — Kirim success                   | `"Perubahan SPK berhasil dikirim"`          | AC-10.14           |
| Proses SPK Section III — Simpan (lampiran) | `"Lampiran SPK berhasil disimpan"`          | AC-09.04           |
| Proses SPK final — Kirim                   | `"SPK berhasil diproses"`                   | AC-09.07           |
| Penambahan UJ — Simpan                     | `"Uang Jalan Tambahan berhasil disimpan"`   | AC-05.03           |
| Penambahan UJ — Kirim                      | `"Uang Jalan Tambahan berhasil dikirim"`    | AC-05.05           |

## Server-Error Mapping

`"Kirim"` failures map to inline form errors, not toasts. Reference table:

| Server error code                  | Field(s) to flag                                 | Inline message                                | AC       |
| ---------------------------------- | ------------------------------------------------ | --------------------------------------------- | -------- |
| `DUPLICATE_DELIVERY_NOTE_NUMBER`   | `delivery_note_number`                           | `"No. Surat Jalan sudah terpakai"`            | AC-01.19 |
| `DUPLICATE_DELIVERY_ORDER_NUMBER`  | `delivery_order_number`                          | `"No. DO sudah terpakai"`                     | AC-01.20 |
| Both above on a single response    | both fields                                      | `"No. Surat Jalan dan No. DO sudah terpakai"` | AC-01.21 |
| `TRAVEL_ALLOWANCE_MAPPING_MISSING` | `origin_location_id` + `destination_location_id` | `"Uang Jalan tidak ditemukan untuk rute ini"` | AC-03.01 |
| `VALIDATION_ERROR`                 | per `details[].field`                            | `details[].message`                           | n/a      |

`mapApiErrorToFormErrors(error, setError)` lives in `@/lib/api-errors` — reuse it; do not inline the switch.

## Checklist Before Done

- [ ] Draft key uses the canonical format `terral:draft:<feature>:<scope>:<user_id>`.
- [ ] `defaultValues` is hydrated from `readDraft(...)`.
- [ ] `"Simpan"` calls `saveDraft(draftKey, values)` and never hits the API.
- [ ] `"Kirim"` calls the API; on success it calls `clearDraft(draftKey)` and only then toasts.
- [ ] On API failure, errors map to inline form errors via `mapApiErrorToFormErrors`. No toast.
- [ ] Button state machine matches the AC: Simpan-gate-by-validity, Kirim-gate-by-Simpan, Cetak-gate-by-Kirim, Kembali-gate-by-Cetak (where applicable).
- [ ] Bahasa Indonesia toast strings copied verbatim from the table above; no English fallback.
- [ ] Attachments upload via multipart on file-select. No `File` instance ever passes through `saveDraft`.
- [ ] `useAuth().logout` calls `clearAllDraftsFor(user.id)`.
- [ ] Zod schema imported from the endpoint's `<endpoint>.schema.ts`, not redeclared. Cross-cutting enums imported from `@terral/shared`.
- [ ] `bun run type-check && bun run lint && bun run fmt && bun run test && bun run build` all pass (or `bun run complete-check`).

## Anti-Patterns

- Calling the API from `handleSimpan`. The whole point of Simpan is offline draft persistence.
- Storing `File` objects, `FormData`, or any other non-serializable in the draft.
- Per-form draft helpers (`saveCreateSpkDraft`, etc.). Always use the generic `@/lib/local-draft` API.
- Forgetting to clear the draft on `"Kirim"` success — leaves stale data for the next session.
- Inline English fallback strings like `"Saved!"` — every user-facing string is Bahasa Indonesia and lives in the table above.
- Adding a third draft scope without a `<user_id>` suffix.

## Related Skills

- `add-frontend-feature` — the full MVP feature shape; use this for views without the two-button contract, or when wiring auth/routing for the first time.
- `add-api-endpoint` — for the matching backend endpoint that `"Kirim"` calls.
- `add-shared-schema` — when introducing a new cross-cutting literal union referenced by the form.
