import { withRbac } from "@/middleware/rbac";
import { workOrderPdfHandler } from "@/modules/documents/work-order-pdf/work-order-pdf.handler";

/**
 * SPK two-copy PDF download (standalone; voucher PDF is separate)
 * @tag documents
 * @response WorkOrderPdfResponse
 * @auth bearer
 * @openapi
 */
export const GET = withRbac(["fieldman_1", "fieldman_2", "super_admin"], workOrderPdfHandler);
