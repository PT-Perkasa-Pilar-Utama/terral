import type { BadgeVariant } from "@/components/badge";
import type { VoucherStatus } from "@terral/shared";

export const VOUCHER_STATUS_VARIANT: Record<VoucherStatus, BadgeVariant> = {
  redeemed: "success",
  active: "warning",
  invalidated: "neutral",
};
