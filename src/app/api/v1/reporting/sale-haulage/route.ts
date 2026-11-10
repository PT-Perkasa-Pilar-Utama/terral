import { withRbac } from "@/middleware/rbac";
import { saleHaulageHandler } from "@/modules/reporting/sale-haulage/sale-haulage.handler";

/**
 * Rekapitulasi Penjualan Ongkos Angkut list (US-R19–R24, AC-R19.01–R19.06, AC-R20.01–R20.06, AC-R21.01–R21.06, AC-R22.08, AC-R23.01, AC-R24.07)
 * @tag reporting
 * @response SaleHaulageResponse
 * @auth bearer
 * @openapi
 */
export const GET = withRbac(["super_admin"], saleHaulageHandler);
