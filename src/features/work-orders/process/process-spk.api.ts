import { apiFetch } from "@/lib/api-client";
import type { ApiResult } from "@/lib/api-client";
import type { WorkOrderDetail } from "@/modules/work-orders/work-orders.schema";
import type { WorkOrderAttachmentUploaded } from "@/modules/work-orders/work-orders.schema";
import type {
  ProcessWorkOrderRequest,
  ProcessWorkOrderResponse,
} from "@/modules/work-orders/process/process.schema";
import type { AttachmentCategory } from "@terral/shared";

export const processSpkApi = {
  async getDetail(id: string): Promise<ApiResult<WorkOrderDetail>> {
    return apiFetch<WorkOrderDetail>(`/work-orders/${id}`);
  },

  async processSubmit(
    id: string,
    payload: ProcessWorkOrderRequest,
  ): Promise<ApiResult<ProcessWorkOrderResponse["data"]>> {
    return apiFetch<ProcessWorkOrderResponse["data"]>(`/work-orders/${id}/process`, {
      method: "PATCH",
      body: payload,
    });
  },

  async editSubmit(
    id: string,
    payload: ProcessWorkOrderRequest,
  ): Promise<ApiResult<ProcessWorkOrderResponse["data"]>> {
    return apiFetch<ProcessWorkOrderResponse["data"]>(`/work-orders/${id}`, {
      method: "PATCH",
      body: payload,
    });
  },

  async uploadAttachment(
    workOrderId: string,
    category: AttachmentCategory,
    file: File,
  ): Promise<ApiResult<WorkOrderAttachmentUploaded>> {
    const formData = new FormData();
    formData.append("category", category);
    formData.append("file", file);
    return apiFetch<WorkOrderAttachmentUploaded>(`/work-orders/${workOrderId}/attachments`, {
      method: "POST",
      body: formData,
    });
  },

  async deleteAttachment(workOrderId: string, attachmentId: string): Promise<ApiResult<undefined>> {
    return apiFetch<undefined>(`/work-orders/${workOrderId}/attachments/${attachmentId}`, {
      method: "DELETE",
    });
  },
};
