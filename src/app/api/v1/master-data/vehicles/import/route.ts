import { withRbac } from "@/middleware/rbac";
import { vehiclesImportHandler } from "@/modules/master-data/vehicles-import/vehicles-import.handler";

/**
 * Kendaraan — import list from Excel (Super Admin only)
 * @tag master-data
 * @body VehiclesImportRequest
 * @response VehiclesImportResponse
 * @auth bearer
 * @openapi
 */
export const POST = withRbac(["super_admin"], vehiclesImportHandler);
