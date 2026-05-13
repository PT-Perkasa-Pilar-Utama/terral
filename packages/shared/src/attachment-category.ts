import { z } from "zod";

// Four mandatory categories plus optional "others" (multi-file). See AC-09.01
// and AC-09.03 for the precondition that all four mandatories must be
// uploaded before "Kirim" activates.
export const attachmentCategorySchema = z.enum([
  "surat_jalan_perusahaan",
  "surat_jalan_asal",
  "surat_penjualan_asal",
  "surat_penerimaan_tujuan",
  "others",
]);
export type AttachmentCategory = z.infer<typeof attachmentCategorySchema>;

export const MANDATORY_ATTACHMENT_CATEGORIES: ReadonlyArray<Exclude<AttachmentCategory, "others">> =
  ["surat_jalan_perusahaan", "surat_jalan_asal", "surat_penjualan_asal", "surat_penerimaan_tujuan"];

export const ATTACHMENT_CATEGORY_LABELS: Record<AttachmentCategory, string> = {
  surat_jalan_perusahaan: "Surat Jalan Perusahaan",
  surat_jalan_asal: "Surat Jalan Asal (Quarry)",
  surat_penjualan_asal: "Surat Penjualan Asal (Quarry)",
  surat_penerimaan_tujuan: "Surat Penerimaan Tujuan (Pelanggan)",
  others: "Lain-Lain",
};
