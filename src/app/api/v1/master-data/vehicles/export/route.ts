import { withRbac } from "@/middleware/rbac";
import { vehiclesExportHandler } from "@/modules/master-data/vehicles-export/vehicles-export.handler";

/**
 * Kendaraan — export active vehicles to Excel (Super Admin only)
 * @tag master-data
 * @body VehiclesExportRequest
 * @response VehiclesExportResponse
 * @auth bearer
 * @openapi
 */
export const GET = withRbac(["super_admin"], vehiclesExportHandler);
