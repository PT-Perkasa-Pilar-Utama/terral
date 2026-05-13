import { withRbac } from "@/middleware/rbac";
import { additionalVoucherPrintHandler } from "@/modules/documents/additional-voucher-print/additional-voucher-print.handler";

/**
 * Additional voucher print HTML (AC-12.02)
 * @tag documents
 * @response AdditionalVoucherPrintResponse
 * @auth bearer
 * @openapi
 */
export const GET = withRbac(["fieldman_1", "super_admin"], additionalVoucherPrintHandler);
