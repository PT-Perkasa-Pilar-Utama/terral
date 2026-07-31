import { withRbac } from "@/middleware/rbac";
import { suppliersExportHandler } from "@/modules/master-data/suppliers-export/suppliers-export.handler";

/**
 * Pemasok — export active suppliers to Excel (Super Admin only)
 * @tag master-data
 * @body SuppliersExportRequest
 * @response SuppliersExportResponse
 * @auth bearer
 * @openapi
 */
export const GET = withRbac(["super_admin"], suppliersExportHandler);
