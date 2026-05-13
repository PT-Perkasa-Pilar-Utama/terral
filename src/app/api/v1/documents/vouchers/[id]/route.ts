import { withRbac } from "@/middleware/rbac";
import { voucherPrintHandler } from "@/modules/documents/voucher-print/voucher-print.handler";

/**
 * Primary voucher print HTML (AC-04.03)
 * @tag documents
 * @response VoucherPrintResponse
 * @auth bearer
 * @openapi
 */
export const GET = withRbac(["fieldman_1", "super_admin"], voucherPrintHandler);
