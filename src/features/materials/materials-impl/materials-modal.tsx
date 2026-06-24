"use client";

import type { JSX } from "react";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "@/lib/zod";
import { Input } from "@/components/input";
import { Select } from "@/components/dropdown";
import { SideModal } from "@/components/side-modal";

import type { MaterialRow } from "./types";
import type { materialsCreateRequest } from "@/modules/master-data/materials-create/materials-create.schema";
import type { materialsUpdateRequest } from "@/modules/master-data/materials-update/materials-update.schema";

// KNOWN CONTRACT GAPS — do not silently work around these from FE; flagged for
// a BE ticket. docs/api-specs/07-master-data.md (POST /master-data/materials)
// specifies:
//   - `category` (string, required)
//   - `default_unit`: "ton" | "m3" | "RIT"
// The BE scaffold's materialCreateSchema / materialPatchSchema (see
// master-data.schema.ts) has neither: no `category` field at all, and
// `default_unit` only allows "ton" | "m3" (no "RIT"). Per CODING_STANDARD
// §3.9 the scaffold's HTTP contract is supposed to already match the spec,
// so this mismatch needs a BE fix, not an FE patch.
//
// Consequence: we cannot use materialsCreateRequestSchema /
// materialsUpdateRequestSchema as this form's zodResolver — they would
// reject "RIT" and don't validate `category` at all. formSchema below exists
// only as a stand-in client-side validator that matches the spec's documented
// shape. Delete formSchema and switch the resolver to the real BE schemas
// once BE adds `category` and "RIT" there.
const UNIT_VALUES = ["ton", "m3", "RIT"] as const;

const UNIT_OPTIONS: { label: string; value: string }[] = [
  { label: "Ton", value: "ton" },
  { label: "M3", value: "m3" },
  { label: "RIT", value: "RIT" },
];

const formSchema = z.object({
  code: z.string().min(1, "Kode Barang/Jasa wajib diisi"),
  name: z.string().min(1, "Nama Barang/Jasa wajib diisi"),
  category: z.string().min(1, "Kategori wajib diisi"),
  default_unit: z.enum(UNIT_VALUES, { message: "Unit default wajib dipilih" }),
});

export type MaterialsFormData = z.infer<typeof formSchema>;

export type MaterialsModalProps = {
  mode: "create" | "edit";
  material: MaterialRow | null;
  categories: { id: string; name: string }[];
  isSubmitting: boolean;
  onClose: () => void;
  onSubmit: (
    payload:
      | { mode: "create"; data: materialsCreateRequest }
      | { mode: "edit"; data: materialsUpdateRequest },
  ) => Promise<{ ok: true } | { ok: false; error: { code: string; message: string } }>;
};

export default function MaterialsModal({
  mode,
  material,
  categories,
  isSubmitting,
  onClose,
  onSubmit,
}: MaterialsModalProps): JSX.Element {
  const {
    register,
    handleSubmit,
    setError,
    reset,
    formState: { errors },
  } = useForm<MaterialsFormData>({
    resolver: zodResolver(formSchema),
    defaultValues: { code: "", name: "", category: "", default_unit: "ton" },
  });

  useEffect(() => {
    if (mode === "edit" && material) {
      reset({
        code: material.code,
        name: material.name,
        category: material.category ?? "",
        default_unit: (material.default_unit as MaterialsFormData["default_unit"]) || "ton",
      });
    } else {
      reset({ code: "", name: "", category: "", default_unit: "ton" });
    }
  }, [mode, material, reset]);

  const onFormSubmit = async (data: MaterialsFormData): Promise<void> => {
    // `category` is intentionally dropped before sending — see the contract-gap
    // note above. The BE schema doesn't accept it yet, so sending it would
    // have no effect (or could be rejected if the schema is .strict()).
    // "RIT" can only be selected because formSchema (not the BE schema)
    // validates this form; if the BE rejects "RIT" today, that's the same gap.
    const { category: _category, ...payload } = data;

    const result =
      mode === "create"
        ? await onSubmit({ mode: "create", data: payload as materialsCreateRequest })
        : await onSubmit({ mode: "edit", data: payload as materialsUpdateRequest });

    if (
      !result.ok &&
      (result.error.code === "DUPLICATE_MATERIAL_CODE" || result.error.code === "CONFLICT")
    ) {
      setError("code", { type: "server", message: "Kode Barang/Jasa sudah terdaftar" });
    }
  };

  return (
    <SideModal
      isOpen={true}
      onClose={onClose}
      title={mode === "create" ? "Tambah Barang/Jasa Baru" : "Edit Barang/Jasa"}
      subtitle="Silakan isi form di bawah dengan benar"
      isSubmitting={isSubmitting}
      submitLabel="Simpan"
      cancelLabel="Batal"
      formId="material-form"
    >
      <form id="material-form" onSubmit={handleSubmit(onFormSubmit)} className="space-y-4">
        <Input
          label="Kode Barang/Jasa"
          mandatory
          placeholder="Misal: BMI-001"
          {...register("code")}
          error={errors.code?.message}
          disabled={isSubmitting || mode === "edit"} // Kode dikunci jika sedang dalam mode edit
        />
        <Input
          label="Nama Barang/Jasa"
          mandatory
          placeholder="Ketik di sini"
          {...register("name")}
          error={errors.name?.message}
          disabled={isSubmitting}
        />
        <Select
          label="Kategori"
          mandatory
          placeholder="Pilih Kategori"
          options={categories.map((c) => ({ label: c.name, value: c.name }))} // value diset ke 'name' karena API Barang Jasa menerima string nama kategori
          {...register("category")}
          error={errors.category?.message}
          disabled={isSubmitting}
        />
        <Select
          label="Unit Default"
          mandatory
          placeholder="Pilih Unit"
          options={UNIT_OPTIONS}
          {...register("default_unit")}
          error={errors.default_unit?.message}
          disabled={isSubmitting}
        />
      </form>
    </SideModal>
  );
}
