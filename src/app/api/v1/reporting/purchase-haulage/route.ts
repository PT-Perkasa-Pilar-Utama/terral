import { withRbac } from "@/middleware/rbac";
import { purchaseHaulageHandler } from "@/modules/reporting/purchase-haulage/purchase-haulage.handler";

/**
 * Rekapitulasi Pembelian Jasa Angkut list (US-R01–R06, AC-R01.02–R01.06)
 * @tag reporting
 * @response PurchaseHaulageResponse
 * @auth bearer
 * @openapi
 */
export const GET = withRbac(["super_admin"], purchaseHaulageHandler);
