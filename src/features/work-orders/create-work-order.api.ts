import { apiFetch } from "@/lib/api-client";
import type { ApiResult } from "@/lib/api-client";
import type {
  CreateWorkOrderRequest,
  CreateWorkOrderResponse,
} from "@/modules/work-orders/create/create.schema";

export const createWorkOrderApi = {
  async create(input: CreateWorkOrderRequest): Promise<ApiResult<CreateWorkOrderResponse["data"]>> {
    return apiFetch<CreateWorkOrderResponse["data"]>("/work-orders", {
      method: "POST",
      body: input,
    });
  },

  async lookupTravelAllowance(
    originId: string,
    destinationId: string,
  ): Promise<ApiResult<{ amount: number; currency: string }>> {
    const params = new URLSearchParams({
      origin_location_id: originId,
      destination_location_id: destinationId,
    });
    return apiFetch<{ amount: number; currency: string }>(
      `/master-data/travel-allowance-rates/lookup?${params.toString()}`,
    );
  },
};
