export type VoucherForNumberResolution = {
  id: string;
  type: "primary" | "additional";
  workOrderNumber: string;
};

export type AdditionalVoucherIssuedInfo = {
  id: string;
};

export const MANUAL_VOUCHER_CODE_PATTERN = /^[0-9a-f]{8}$/i;
export const MANUAL_VOUCHER_RATE_LIMIT_MAX = 10;
export const MANUAL_VOUCHER_RATE_LIMIT_WINDOW_SECONDS = 60;

/**
 * Checks whether the supplied token/credential is an 8-character hexadecimal manual voucher code.
 */
export function isManualVoucherCode(token: string): boolean {
  return MANUAL_VOUCHER_CODE_PATTERN.test(token);
}

/**
 * Formats the 8-character uppercase manual voucher code from a voucher UUID.
 */
export function formatManualVoucherCode(voucherId: string): string {
  return voucherId.slice(0, 8).toUpperCase();
}

/**
 * Resolves a voucher's display number, appending the correct -T suffix for additional vouchers.
 */
export function resolveVoucherNumber(
  voucher: VoucherForNumberResolution,
  additionalVouchersSortedAsc: AdditionalVoucherIssuedInfo[],
): string {
  if (voucher.type !== "additional") {
    return `VCH-${voucher.workOrderNumber}`;
  }

  const idx = additionalVouchersSortedAsc.findIndex((v) => v.id === voucher.id);
  if (idx !== -1) {
    return `VCH-${voucher.workOrderNumber}-T${idx + 1}`;
  }

  return `VCH-${voucher.workOrderNumber}`;
}
