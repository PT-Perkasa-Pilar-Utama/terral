import { z } from "@/lib/zod";
import { successEnvelope } from "@/lib/api-envelope";

export const voucherRedemptionsListRequestSchema = z.object({
  q: z.string().optional(),
  date_from: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Format date_from harus YYYY-MM-DD")
    .optional(),
  date_to: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Format date_to harus YYYY-MM-DD")
    .optional(),
  date_field: z.enum(["issued_at", "redeemed_at"]).optional().default("redeemed_at"),
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(20),
});
export type VoucherRedemptionsListRequest = z.infer<typeof voucherRedemptionsListRequestSchema>;

export const voucherRedemptionsListResponseSchema = successEnvelope(
  z.object({
    totals: z.object({
      total_redemptions_count: z.number(),
      total_redeemed_amount: z.number(),
    }),
    items: z.array(
      z.object({
        id: z.string().uuid(),
        work_order_id: z.string().uuid(),
        type: z.enum(["primary", "additional"]),
        voucher_number: z.string(),
        issued_at: z.string(),
        status: z.literal("redeemed"),
        redeemed_at: z.string(),
        received_by_name: z.string(),
        redeemed_by_name: z.string().nullable(),
      }),
    ),
  }),
);
export type VoucherRedemptionsListResponse = z.infer<typeof voucherRedemptionsListResponseSchema>;
