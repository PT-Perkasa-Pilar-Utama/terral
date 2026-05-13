import { voucherRedeemHandler } from "@/modules/documents/voucher-redeem/voucher-redeem.handler";

/**
 * Public QR redeem callback (?t=qr_token). Returns HTML confirmation.
 * @tag documents
 * @response VoucherRedeemResponse
 * @openapi
 */
export const POST = voucherRedeemHandler;
