import { z } from "@/lib/zod";
import { successEnvelope } from "@/lib/api-envelope";

export const attachmentsDeleteResponseSchema = successEnvelope(
  z.object({ id: z.string().uuid(), deleted: z.literal(true) }),
);
export type AttachmentsDeleteResponse = z.infer<typeof attachmentsDeleteResponseSchema>;

export const MOCK_RESPONSE: AttachmentsDeleteResponse = {
  success: true,
  data: {
    id: "33334444-5555-6666-7777-888899990099",
    deleted: true,
  },
};
