import { withRbac } from "@/middleware/rbac";
import { reportingExportHandler } from "@/modules/reporting/export/export.handler";

/**
 * Export report as XLSX (AC-R32.01–R32.06)
 * @tag reporting
 * @auth bearer
 * @openapi
 */
export const GET = withRbac(["super_admin"], reportingExportHandler);
