import { z } from "@/lib/zod";
import { successEnvelope } from "@/lib/api-envelope";

export const storagePresignedResponseSchema = successEnvelope(
  z.object({ download_url: z.string(), expires_at: z.string() }),
);
export type StoragePresignedResponse = z.infer<typeof storagePresignedResponseSchema>;

export const storagePresignedParamsSchema = z.object({
  key: z.string().min(1, "Key is required"),
});
export type StoragePresignedParams = z.infer<typeof storagePresignedParamsSchema>;

export const MOCK_RESPONSE: StoragePresignedResponse = {
  success: true,
  data: {
    download_url: "https://s3.example.test/dev/work-orders/260110-0017/lampiran_v1.pdf?sig=...",
    expires_at: "2026-01-11T16:25:00+07:00",
  },
};
