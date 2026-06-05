import { z } from "@/lib/zod";
import { successEnvelope } from "@/lib/api-envelope";
import { workOrderAttachmentSchema } from "../work-orders.schema";

export const attachmentsListResponseSchema = successEnvelope(z.array(workOrderAttachmentSchema));
export type AttachmentsListResponse = z.infer<typeof attachmentsListResponseSchema>;

export const attachmentsListParamsSchema = z.object({
  id: z.string().uuid("ID SPK harus berupa UUID"),
});
export type AttachmentsListParams = z.infer<typeof attachmentsListParamsSchema>;

export const MOCK_RESPONSE: AttachmentsListResponse = {
  success: true,
  data: [
    {
      id: "33334444-5555-6666-7777-888899990001",
      category: "surat_jalan_perusahaan",
      original_name: "surat_jalan.pdf",
      mime_type: "application/pdf",
      size_bytes: 2048576,
      download_url:
        "https://s3.example.test/dev/work-orders/260110-0017/surat_jalan_perusahaan_v1.pdf?sig=...",
      uploaded_at: "2026-01-11T16:15:00+07:00",
    },
  ],
};
