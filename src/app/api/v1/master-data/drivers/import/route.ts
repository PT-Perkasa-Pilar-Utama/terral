import { withRbac } from "@/middleware/rbac";
import { driversImportHandler } from "@/modules/master-data/drivers-import/drivers-import.handler";

/**
 * Sopir — import list from Excel (Super Admin only)
 * @tag master-data
 * @body DriversImportRequest
 * @response DriversImportResponse
 * @auth bearer
 * @openapi
 */
export const POST = withRbac(["super_admin"], driversImportHandler);
