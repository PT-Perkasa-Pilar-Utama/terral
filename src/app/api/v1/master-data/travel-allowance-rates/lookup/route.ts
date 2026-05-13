import { withRbac } from "@/middleware/rbac";
import { travelAllowanceRatesLookupHandler } from "@/modules/master-data/travel-allowance-rates-lookup/travel-allowance-rates-lookup.handler";

/**
 * Lookup amount by (origin_location_id, destination_location_id)
 * @tag master-data
 * @response TravelAllowanceRatesLookupResponse
 * @auth bearer
 * @openapi
 */
export const GET = withRbac(
  ["fieldman_1", "fieldman_2", "super_admin"],
  travelAllowanceRatesLookupHandler,
);
