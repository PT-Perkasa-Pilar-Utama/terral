import { withRbac } from "@/middleware/rbac";
import { locationsBulkDeleteHandler } from "@/modules/master-data/locations-bulk-delete/locations-bulk-delete.handler";

/**
 * Lokasi — bulk delete (Super Admin only)
 * @tag master-data
 * @body locationsBulkDeleteRequest
 * @response locationsBulkDeleteResponse
 * @auth bearer
 * @openapi
 */
export const POST = withRbac(["super_admin"], locationsBulkDeleteHandler);
