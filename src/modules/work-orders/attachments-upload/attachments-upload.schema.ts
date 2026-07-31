import { z } from "@/lib/zod";
import { successEnvelope } from "@/lib/api-envelope";
import { workOrderAttachmentUploadedSchema } from "../work-orders.schema";

export const attachmentsUploadResponseSchema = successEnvelope(workOrderAttachmentUploadedSchema);
export type AttachmentsUploadResponse = z.infer<typeof attachmentsUploadResponseSchema>;

export const attachmentsUploadParamsSchema = z.object({
  id: z.string().uuid("ID SPK harus berupa UUID"),
});
export type AttachmentsUploadParams = z.infer<typeof attachmentsUploadParamsSchema>;

export const attachmentsUploadRequestSchema = z.object({
  category: z.enum([
    "surat_jalan_perusahaan",
    "surat_jalan_asal",
    "surat_penjualan_asal",
    "surat_penerimaan_tujuan",
    "others",
  ]),
});
export type AttachmentsUploadRequest = z.infer<typeof attachmentsUploadRequestSchema>;

export const MOCK_RESPONSE: AttachmentsUploadResponse = {
  success: true,
  data: {
    id: "33334444-5555-6666-7777-888899990001",
    category: "surat_jalan_perusahaan",
    original_name: "surat_jalan.pdf",
    version: 1,
    uploaded_at: "2026-01-11T16:15:00.000Z",
  },
};
