import { withRbac } from "@/middleware/rbac";
import { voucherPdfHandler } from "@/modules/documents/voucher-pdf/voucher-pdf.handler";

/**
 * Voucher PDF download with PNG QR code (primary & additional)
 * @tag documents
 * @response VoucherPdfResponse
 * @auth bearer
 * @openapi
 */
export const GET = withRbac(["fieldman_1", "super_admin"], voucherPdfHandler);
