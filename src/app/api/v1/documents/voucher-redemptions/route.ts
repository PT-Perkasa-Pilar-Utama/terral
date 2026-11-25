import { withRbac } from "@/middleware/rbac";
import { listVoucherRedemptionsHandler } from "@/modules/documents/voucher-redemptions/list.handler";

/**
 * Global Riwayat Pencairan Kasir (AC-28.01, AC-28.03)
 * @tag documents
 * @queryParams voucherRedemptionsListRequestSchema
 * @response VoucherRedemptionsListResponse
 * @auth bearer
 * @openapi
 */
export const GET = withRbac(["cashier"], listVoucherRedemptionsHandler);
