import { withRbac } from "@/middleware/rbac";
import { voucherScanHandler } from "@/modules/documents/voucher-scan/scan.handler";

/**
 * Scan voucher uang jalan (AC-29.02)
 * @tag documents
 * @queryParams voucherScanRequestSchema
 * @response VoucherScanResponse
 * @auth bearer
 * @openapi
 */
export const GET = withRbac(["cashier"], voucherScanHandler);
