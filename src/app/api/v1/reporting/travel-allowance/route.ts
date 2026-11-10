import { withRbac } from "@/middleware/rbac";
import { travelAllowanceHandler } from "@/modules/reporting/travel-allowance/travel-allowance.handler";

/**
 * Rekapitulasi Uang Jalan list (US-R25–R30, AC-R25.01–R25.04, AC-R26.01–R26.05, AC-R27.01–R27.06, AC-R29.01)
 * @tag reporting
 * @response TravelAllowanceResponse
 * @auth bearer
 * @openapi
 */
export const GET = withRbac(["super_admin"], travelAllowanceHandler);
