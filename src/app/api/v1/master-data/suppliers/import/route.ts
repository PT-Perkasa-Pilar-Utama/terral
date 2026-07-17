import { withRbac } from "@/middleware/rbac";
import { suppliersImportHandler } from "@/modules/master-data/suppliers-import/suppliers-import.handler";

/**
 * Pemasok — import list from Excel (Super Admin only)
 * @tag master-data
 * @body SuppliersImportRequest
 * @response SuppliersImportResponse
 * @auth bearer
 * @openapi
 */
export const POST = withRbac(["super_admin"], suppliersImportHandler);
