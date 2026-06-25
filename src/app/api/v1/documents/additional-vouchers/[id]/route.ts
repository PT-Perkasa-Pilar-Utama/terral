import { withRbac } from "@/middleware/rbac";
import { additionalVoucherPrintHandler } from "@/modules/documents/additional-voucher-print/additional-voucher-print.handler";
import { additionalVoucherReprintHandler } from "@/modules/documents/additional-voucher-reprint/additional-voucher-reprint.handler";

/**
 * Additional voucher print HTML (AC-12.02)
 * @tag documents
 * @response AdditionalVoucherPrintResponse
 * @auth bearer
 * @openapi
 */
export const GET = withRbac(["fieldman_1", "super_admin"], additionalVoucherPrintHandler);

/**
 * Reprint additional voucher (AC-05.06)
 * @tag documents
 * @body AdditionalVoucherReprintRequest
 * @response AdditionalVoucherReprintResponse
 * @auth bearer
 * @openapi
 */
export const POST = withRbac(["super_admin"], additionalVoucherReprintHandler);
