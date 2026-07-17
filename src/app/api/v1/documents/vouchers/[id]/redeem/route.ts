import { withRbac } from "@/middleware/rbac";
import { voucherRedeemHandler } from "@/modules/documents/voucher-redeem/voucher-redeem.handler";

/**
 * Pencairan voucher uang jalan (AC-29.04)
 * @tag documents
 * @pathParams voucherRedeemPathParamsSchema
 * @queryParams voucherRedeemQueryParamsSchema
 * @response VoucherRedeemResponse
 * @auth bearer
 * @openapi
 */
export const POST = withRbac(["cashier"], voucherRedeemHandler);
