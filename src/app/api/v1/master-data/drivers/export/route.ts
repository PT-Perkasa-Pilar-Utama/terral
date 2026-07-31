import { withRbac } from "@/middleware/rbac";
import { driversExportHandler } from "@/modules/master-data/drivers-export/drivers-export.handler";

/**
 * Sopir — export active drivers to Excel (Super Admin only)
 * @tag master-data
 * @body DriversExportRequest
 * @response DriversExportResponse
 * @auth bearer
 * @openapi
 */
export const GET = withRbac(["super_admin"], driversExportHandler);
