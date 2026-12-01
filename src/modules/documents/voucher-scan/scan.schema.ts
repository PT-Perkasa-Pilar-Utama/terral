import { z } from "@/lib/zod";
import { successEnvelope } from "@/lib/api-envelope";

export const voucherScanRequestSchema = z.object({
  t: z
    .string()
    .trim()
    .min(1, "Token tidak boleh kosong")
    .describe("Token QR voucher atau Kode Voucher manual 8 karakter heksadesimal"),
});
export type VoucherScanRequest = z.infer<typeof voucherScanRequestSchema>;

export const voucherScanResponseSchema = successEnvelope(
  z.object({
    voucher_id: z.string().uuid(),
    type: z.enum(["primary", "additional"]),
    status: z.enum(["active", "redeemed"]),
    driver_name: z.string(),
    vehicle_plate_number: z.string(),
    origin_location_name: z.string(),
    destination_location_name: z.string(),
    printed_at: z.string(),
    amount: z.number(),
  }),
);
export type VoucherScanResponse = z.infer<typeof voucherScanResponseSchema>;
