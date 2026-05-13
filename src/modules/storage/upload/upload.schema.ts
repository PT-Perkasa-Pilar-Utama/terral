import { z } from "@/lib/zod";
import { successEnvelope } from "@/lib/api-envelope";

export const storageUploadResponseSchema = successEnvelope(
  z.object({ key: z.string(), size_bytes: z.number().int() }),
);
export type StorageUploadResponse = z.infer<typeof storageUploadResponseSchema>;

export const MOCK_RESPONSE: StorageUploadResponse = {
  success: true,
  data: {
    key: "dev/work-orders/260110-0017/lampiran_v1.pdf",
    size_bytes: 2048576,
  },
};
