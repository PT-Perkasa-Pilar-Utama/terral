import type { z } from "@/lib/zod";
import { successEnvelope } from "@/lib/api-envelope";
import { workOrderAttachmentUploadedSchema } from "../work-orders.schema";

export const attachmentsUploadResponseSchema = successEnvelope(workOrderAttachmentUploadedSchema);
export type AttachmentsUploadResponse = z.infer<typeof attachmentsUploadResponseSchema>;

export const MOCK_RESPONSE: AttachmentsUploadResponse = {
  success: true,
  data: {
    id: "33334444-5555-6666-7777-888899990001",
    category: "surat_jalan_perusahaan",
    original_name: "surat_jalan.pdf",
    stored_key: "dev/work-orders/260110-0017/surat_jalan_perusahaan_v1.pdf",
    is_current: true,
    version: 1,
  },
};
