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
};
