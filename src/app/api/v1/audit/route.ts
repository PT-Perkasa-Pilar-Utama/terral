import { withRbac } from "@/middleware/rbac";
import { listHandler } from "@/modules/audit/list/list.handler";

/**
 * Edit History list with filters (AC-14.01–AC-14.03)
 * @tag audit
 * @response AuditListResponse
 * @auth bearer
 * @openapi
 */
export const GET = withRbac(["super_admin"], listHandler);
