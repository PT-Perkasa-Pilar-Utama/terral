import { withRbac } from "@/middleware/rbac";
import { voucherPrintHandler } from "@/modules/documents/voucher-print/voucher-print.handler";
import { voucherReprintHandler } from "@/modules/documents/voucher-reprint/voucher-reprint.handler";

/**
 * Primary voucher print HTML (AC-04.03)
 * @tag documents
 * @response VoucherPrintResponse
 * @auth bearer
 * @openapi
 */
export const GET = withRbac(["fieldman_1", "super_admin"], voucherPrintHandler);

/**
 * Reprint primary voucher (AC-13.05)
 * @tag documents
 * @body VoucherReprintRequest
 * @response VoucherReprintResponse
 * @auth bearer
 * @openapi
 */
export const POST = withRbac(["super_admin"], voucherReprintHandler);
