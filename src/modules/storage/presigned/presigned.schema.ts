import { z } from "@/lib/zod";
import { successEnvelope } from "@/lib/api-envelope";

export const storagePresignedResponseSchema = successEnvelope(
  z.object({ presigned_url: z.string(), expires_in_seconds: z.number().int() }),
);
export type StoragePresignedResponse = z.infer<typeof storagePresignedResponseSchema>;

export const MOCK_RESPONSE: StoragePresignedResponse = {
  success: true,
  data: {
    presigned_url: "https://s3.example.test/dev/work-orders/260110-0017/lampiran_v1.pdf?sig=...",
    expires_in_seconds: 300,
  },
};
