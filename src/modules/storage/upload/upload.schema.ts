import { z } from "@/lib/zod";
import { successEnvelope } from "@/lib/api-envelope";

export const storageUploadResponseSchema = successEnvelope(
  z.object({
    key: z.string(),
    mime_type: z.string(),
    size_bytes: z.number().int(),
    download_url: z.string(),
    expires_at: z.string(),
  }),
);
export type StorageUploadResponse = z.infer<typeof storageUploadResponseSchema>;

export const MOCK_RESPONSE: StorageUploadResponse = {
  success: true,
  data: {
    key: "dev/work-orders/260110-0017/lampiran_v1.pdf",
    mime_type: "application/pdf",
    size_bytes: 2048576,
    download_url: "https://s3.example.test/dev/work-orders/260110-0017/lampiran_v1.pdf?sig=...",
    expires_at: "2026-01-11T16:20:00+07:00",
  },
};
