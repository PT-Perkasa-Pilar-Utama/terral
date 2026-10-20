import { withRbac } from "@/middleware/rbac";
import { purchaseMaterialHandler } from "@/modules/reporting/purchase-material/purchase-material.handler";

/**
 * Rekapitulasi Pembelian Material list (US-R07–R12, AC-R07.01–R07.05)
 * @tag reporting
 * @response PurchaseMaterialResponse
 * @auth bearer
 * @openapi
 */
export const GET = withRbac(["super_admin"], purchaseMaterialHandler);
