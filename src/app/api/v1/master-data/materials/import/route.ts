import { withRbac } from "@/middleware/rbac";
import { materialsImportHandler } from "@/modules/master-data/materials-import/materials-import.handler";

/**
 * Material — import list from Excel (Super Admin only)
 * @tag master-data
 * @body MaterialsImportRequest
 * @response MaterialsImportResponse
 * @auth bearer
 * @openapi
 */
export const POST = withRbac(["super_admin"], materialsImportHandler);
