import { z } from "@/lib/zod";

export const attachmentsDeleteResponseSchema = z.null();
export type AttachmentsDeleteResponse = null;

export const attachmentsDeleteParamsSchema = z.object({
  id: z.string().uuid("ID SPK harus berupa UUID"),
  attachmentId: z.string().uuid("ID Lampiran harus berupa UUID"),
});
export type AttachmentsDeleteParams = z.infer<typeof attachmentsDeleteParamsSchema>;

export const MOCK_RESPONSE: AttachmentsDeleteResponse = null;
