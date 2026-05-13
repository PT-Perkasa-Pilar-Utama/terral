import { z } from "zod";

// Voucher record type. "primary" is the Uang Jalan Dimuka voucher issued at SPK
// creation. "additional" is the Uang Jalan Tambahan voucher issued by Super
// Admin after the primary has been redeemed (AC-05.01 ff).
export const voucherTypeSchema = z.enum(["primary", "additional"]);
export type VoucherType = z.infer<typeof voucherTypeSchema>;

// State machine: active -> invalidated (on reprint) | redeemed (on QR scan).
// Reprint inserts a fresh active row and flips the prior row to invalidated
// (instruction.md item 5).
export const voucherStatusSchema = z.enum(["active", "invalidated", "redeemed"]);
export type VoucherStatus = z.infer<typeof voucherStatusSchema>;

// UI label maps voucher status to the Bahasa Indonesia pill text (AC-11.04,
// AC-11.05). `invalidated` shows the same label as `active` so a reprint never
// surfaces as "Belum Terbayar" on the prior, now-dead row.
export const VOUCHER_STATUS_PILL_LABEL: Record<VoucherStatus, string> = {
  active: "Belum Terbayar",
  invalidated: "Belum Terbayar",
  redeemed: "Terbayar",
};
