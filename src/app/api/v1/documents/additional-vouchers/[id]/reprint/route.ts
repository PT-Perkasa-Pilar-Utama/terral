import { withRbac } from "@/middleware/rbac";
import { additionalVoucherReprintHandler } from "@/modules/documents/additional-voucher-reprint/additional-voucher-reprint.handler";

/**
 * Reissue QR for additional voucher
 * @tag documents
 * @response AdditionalVoucherReprintResponse
 * @auth bearer
 * @openapi
 */
export const POST = withRbac(["fieldman_1", "super_admin"], additionalVoucherReprintHandler);
