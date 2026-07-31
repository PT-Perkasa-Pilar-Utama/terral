export type VoucherForNumberResolution = {
  id: string;
  type: "primary" | "additional";
  workOrderNumber: string;
};

export type AdditionalVoucherIssuedInfo = {
  id: string;
};

/**
 * Resolves a voucher's display number, appending the correct -T suffix for additional vouchers.
 */
export function resolveVoucherNumber(
  voucher: VoucherForNumberResolution,
  additionalVouchersSortedAsc: AdditionalVoucherIssuedInfo[],
): string {
  if (voucher.type !== "additional") {
    return `V-${voucher.workOrderNumber}`;
  }

  const idx = additionalVouchersSortedAsc.findIndex((v) => v.id === voucher.id);
  if (idx !== -1) {
    return `V-${voucher.workOrderNumber}-T${idx + 1}`;
  }

  return `V-${voucher.workOrderNumber}`;
}
