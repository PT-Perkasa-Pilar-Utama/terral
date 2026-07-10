import { withRbac } from "@/middleware/rbac";
import { locationsExportHandler } from "@/modules/master-data/locations-export/locations-export.handler";

/**
 * Lokasi — export active locations to Excel (Super Admin only)
 * @tag master-data
 * @body LocationsExportRequest
 * @response LocationsExportResponse
 * @auth bearer
 * @openapi
 */
export const GET = withRbac(["super_admin"], locationsExportHandler);
