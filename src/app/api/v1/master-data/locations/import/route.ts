import { withRbac } from "@/middleware/rbac";
import { locationsImportHandler } from "@/modules/master-data/locations-import/locations-import.handler";

/**
 * Lokasi — import list from Excel (Super Admin only)
 * @tag master-data
 * @body LocationsImportRequest
 * @response LocationsImportResponse
 * @auth bearer
 * @openapi
 */
export const POST = withRbac(["super_admin"], locationsImportHandler);
