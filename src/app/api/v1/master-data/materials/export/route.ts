import { withRbac } from "@/middleware/rbac";
import { materialsExportHandler } from "@/modules/master-data/materials-export/materials-export.handler";

/**
 * Material — export all active records to Excel (Super Admin only)
 * @tag master-data
 * @auth bearer
 * @openapi
 */
export const GET = withRbac(["super_admin"], materialsExportHandler);
