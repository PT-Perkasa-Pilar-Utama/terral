import { withRbac } from "@/middleware/rbac";
import { exportHandler } from "@/modules/audit/export/export.handler";

/**
 * XLSX export to S3 + presigned URL (AC-14.04)
 * @tag audit
 * @body AuditExportRequest
 * @response AuditExportResponse
 * @auth bearer
 * @openapi
 */
export const POST = withRbac(["super_admin"], exportHandler);
