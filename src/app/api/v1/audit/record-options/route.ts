import { withRbac } from "@/middleware/rbac";
import { recordOptionsHandler } from "@/modules/audit/record-options/record-options.handler";

/**
 * Autocomplete source for the Edit History "Record ID" filter dropdown (AC-14.02)
 * @tag audit
 * @response AuditRecordOptionsResponse
 * @auth bearer
 * @openapi
 */
export const GET = withRbac(["super_admin"], recordOptionsHandler);
