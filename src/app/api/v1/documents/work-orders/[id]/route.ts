import { withRbac } from "@/middleware/rbac";
import { workOrderPrintHandler } from "@/modules/documents/work-order-print/work-order-print.handler";

/**
 * SPK two-copy print HTML (AC-04.01, AC-04.04)
 * @tag documents
 * @response WorkOrderPrintResponse
 * @auth bearer
 * @openapi
 */
export const GET = withRbac(["fieldman_1", "fieldman_2", "super_admin"], workOrderPrintHandler);
