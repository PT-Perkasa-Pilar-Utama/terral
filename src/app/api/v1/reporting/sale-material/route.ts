import { withRbac } from "@/middleware/rbac";
import { saleMaterialHandler } from "@/modules/reporting/sale-material/sale-material.handler";

/**
 * Rekapitulasi Penjualan Material list (US-R13–R18, AC-R13.01–R13.05, AC-R14.01–R14.06, AC-R15.01–R15.06, AC-R17.01)
 * @tag reporting
 * @response SaleMaterialResponse
 * @auth bearer
 * @openapi
 */
export const GET = withRbac(["super_admin"], saleMaterialHandler);
