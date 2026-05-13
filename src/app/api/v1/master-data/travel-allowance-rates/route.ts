import { withRbac } from "@/middleware/rbac";
import { travelAllowanceRatesListHandler } from "@/modules/master-data/travel-allowance-rates-list/travel-allowance-rates-list.handler";

/**
 * Uang Jalan — list
 * @tag master-data
 * @response TravelAllowanceRatesListResponse
 * @auth bearer
 * @openapi
 */
export const GET = withRbac(
  ["fieldman_1", "fieldman_2", "super_admin"],
  travelAllowanceRatesListHandler,
);

import { travelAllowanceRatesCreateHandler } from "@/modules/master-data/travel-allowance-rates-create/travel-allowance-rates-create.handler";

/**
 * Uang Jalan — create
 * @tag master-data
 * @body TravelAllowanceRatesCreateRequest
 * @response TravelAllowanceRatesCreateResponse
 * @auth bearer
 * @openapi
 */
export const POST = withRbac(["super_admin"], travelAllowanceRatesCreateHandler);
