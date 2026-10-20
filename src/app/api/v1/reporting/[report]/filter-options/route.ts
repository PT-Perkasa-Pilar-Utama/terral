import { withRbac } from "@/middleware/rbac";
import { filterOptionsHandler } from "@/modules/reporting/filter-options/filter-options.handler";

/**
 * Filter options for reporting dropdowns (US-R04/R06/R10/R12/R16/R18/R22/R24/R28/R30, AC-R04.*, AC-R06.06)
 * @tag reporting
 * @response FilterOptionsResponse
 * @auth bearer
 * @openapi
 */
export const GET = withRbac(["super_admin"], filterOptionsHandler);
