import { withRbac } from "@/middleware/rbac";
import { voucherReprintHandler } from "@/modules/documents/voucher-reprint/voucher-reprint.handler";

/**
 * Reissue QR — invalidates the prior token (AC-13.05)
 * @tag documents
 * @response VoucherReprintResponse
 * @auth bearer
 * @openapi
 */
export const POST = withRbac(["fieldman_1", "super_admin"], voucherReprintHandler);
