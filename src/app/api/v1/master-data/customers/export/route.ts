import { withRbac } from "@/middleware/rbac";
import { customersExportHandler } from "@/modules/master-data/customers-export/customers-export.handler";

/**
 * Pelanggan — export all active records to Excel (Super Admin only)
 * @tag master-data
 * @auth bearer
 * @openapi
 */
export const GET = withRbac(["super_admin"], customersExportHandler);
