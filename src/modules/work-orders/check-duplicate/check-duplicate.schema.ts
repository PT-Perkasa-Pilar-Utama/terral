import { z } from "@/lib/zod";
import { successEnvelope } from "@/lib/api-envelope";

export const checkDuplicateRequestSchema = z.object({
  delivery_note_number: z.string().min(1, "No. Surat Jalan wajib diisi"),
  delivery_order_number: z.string().nullable().optional(),
  exclude_work_order_id: z.string().uuid("ID Work Order tidak valid").nullable().optional(),
});

export type CheckDuplicateRequest = z.infer<typeof checkDuplicateRequestSchema>;

export const checkDuplicateResponseSchema = successEnvelope(
  z.object({
    delivery_note_number: z.string(),
    delivery_order_number: z.string().nullable(),
    is_duplicate_delivery_note: z.boolean(),
    is_duplicate_delivery_order: z.boolean(),
  }),
);

export type CheckDuplicateResponse = z.infer<typeof checkDuplicateResponseSchema>;

export const MOCK_REQUEST: CheckDuplicateRequest = {
  delivery_note_number: "2600018",
  delivery_order_number: "260006",
  exclude_work_order_id: null,
};

export const MOCK_RESPONSE: CheckDuplicateResponse = {
  success: true,
  data: {
    delivery_note_number: "2600018",
    delivery_order_number: "260006",
    is_duplicate_delivery_note: false,
    is_duplicate_delivery_order: false,
  },
};
