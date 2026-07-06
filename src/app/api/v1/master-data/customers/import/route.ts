import { withRbac } from "@/middleware/rbac";
import { customersImportHandler } from "@/modules/master-data/customers-import/customers-import.handler";

/**
 * Pelanggan — import list from Excel (Super Admin only)
 * @tag master-data
 * @body CustomersImportRequest
 * @response CustomersImportResponse
 * @auth bearer
 * @openapi
 */
export const POST = withRbac(["super_admin"], customersImportHandler);
