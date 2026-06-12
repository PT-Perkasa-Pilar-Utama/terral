import { withRbac } from "@/middleware/rbac";
import { exportHandler } from "@/modules/audit/export/export.handler";

/**
 * XLSX export — streams binary directly to client (AC-14.04)
 * @tag audit
 * @body AuditExportRequest
 * @auth bearer
 * @openapi
 */
export const POST = withRbac(["super_admin"], exportHandler);
