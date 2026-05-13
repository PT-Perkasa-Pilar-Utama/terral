import { withRbac } from "@/middleware/rbac";
import { travelAllowanceRatesUpdateHandler } from "@/modules/master-data/travel-allowance-rates-update/travel-allowance-rates-update.handler";

/**
 * Uang Jalan — update
 * @tag master-data
 * @body TravelAllowanceRatesUpdateRequest
 * @response TravelAllowanceRatesUpdateResponse
 * @auth bearer
 * @openapi
 */
export const PATCH = withRbac(["super_admin"], travelAllowanceRatesUpdateHandler);

import { travelAllowanceRatesDeleteHandler } from "@/modules/master-data/travel-allowance-rates-delete/travel-allowance-rates-delete.handler";

/**
 * Uang Jalan — soft delete
 * @tag master-data
 * @response TravelAllowanceRatesDeleteResponse
 * @auth bearer
 * @openapi
 */
export const DELETE = withRbac(["super_admin"], travelAllowanceRatesDeleteHandler);
