import { apiFetch, apiFetchBlob } from "@/lib/api-client";
import { downloadBlob } from "@/lib/excel-helpers";
import type { ApiResult } from "@/lib/api-client";
import type {
  CreateWorkOrderRequest,
  CreateWorkOrderResponse,
} from "@/modules/work-orders/create/create.schema";
import type { CheckDuplicateResponse } from "@/modules/work-orders/check-duplicate/check-duplicate.schema";

export const createWorkOrderApi = {
  async create(input: CreateWorkOrderRequest): Promise<ApiResult<CreateWorkOrderResponse["data"]>> {
    const sanitizedInput = {
      ...input,
      material_id: input.material_id && input.material_id.trim() !== "" ? input.material_id : null,
      delivery_order_number:
        input.delivery_order_number && input.delivery_order_number.trim() !== ""
          ? input.delivery_order_number
          : null,
    };
    return apiFetch<CreateWorkOrderResponse["data"]>("/work-orders", {
      method: "POST",
      body: sanitizedInput,
    });
  },

  async lookupTravelAllowance(
    originId: string,
    destinationId: string,
    vehicleId: string,
  ): Promise<ApiResult<{ amount: number; currency: string }>> {
    const params = new URLSearchParams({
      origin_location_id: originId,
      destination_location_id: destinationId,
      vehicle_id: vehicleId,
    });
    return apiFetch<{ amount: number; currency: string }>(
      `/master-data/travel-allowance-rates/lookup?${params.toString()}`,
    );
  },

  async checkDuplicate(
    deliveryNote: string,
    deliveryOrder?: string | null,
  ): Promise<ApiResult<CheckDuplicateResponse["data"]>> {
    return apiFetch<CheckDuplicateResponse["data"]>("/work-orders/check-duplicate", {
      method: "POST",
      body: {
        delivery_note_number: deliveryNote,
        delivery_order_number: deliveryOrder || null,
      },
    });
  },

  async getWorkOrderPdf(id: string): Promise<ApiResult<Blob>> {
    return apiFetchBlob(`/documents/work-orders/${id}/pdf`);
  },

  async getVoucherPdf(voucherId: string): Promise<ApiResult<Blob>> {
    return apiFetchBlob(`/documents/vouchers/${voucherId}/pdf`);
  },
};

/** What is needed after a successful create to print and download the SPK and its voucher. */
export type CreatedWorkOrderFiles = {
  workOrderId: string;
  workOrderNumber: string;
  orderDate: string;
  primaryVoucherId: string | null;
};

const VOUCHER_TAB_DELAY_MS = 100;

/**
 * Opens the print view of the SPK and, when there is one, of its voucher in new tabs.
 * Call it synchronously from the click handler so the browser does not block the popups.
 */
export function openPrintTabs({ workOrderId, primaryVoucherId }: CreatedWorkOrderFiles): void {
  window.open(`/print/work-orders/${workOrderId}`, "_blank");
  if (primaryVoucherId) {
    setTimeout(
      () => window.open(`/print/vouchers/${primaryVoucherId}`, "_blank"),
      VOUCHER_TAB_DELAY_MS,
    );
  }
}

// A second download fired in the same tick is dropped or prompted by browsers,
// so the voucher PDF waits briefly after the SPK PDF.
const SECOND_DOWNLOAD_DELAY_MS = 300;

export const PDF_DOWNLOAD_FAILED_MESSAGE =
  "SPK berhasil dibuat, namun gagal mengunduh PDF. Anda dapat mencetak dari daftar Ongoing.";

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Fetches and downloads the SPK PDF and, when a primary voucher exists, the voucher PDF.
 * Resolves true only if every requested file was downloaded. Never throws, so a failed
 * PDF cannot block the caller from navigating on.
 */
export async function downloadCreatedWorkOrderFiles({
  workOrderId,
  workOrderNumber,
  orderDate: dateStr,
  primaryVoucherId,
}: CreatedWorkOrderFiles): Promise<boolean> {
  try {
    const [spk, voucher] = await Promise.all([
      createWorkOrderApi.getWorkOrderPdf(workOrderId),
      primaryVoucherId ? createWorkOrderApi.getVoucherPdf(primaryVoucherId) : null,
    ]);

    if (spk.ok) downloadBlob(spk.data, `SPK-${workOrderNumber}-${dateStr}.pdf`);
    if (voucher?.ok) {
      await sleep(SECOND_DOWNLOAD_DELAY_MS);
      downloadBlob(voucher.data, `Voucher-${workOrderNumber}-${dateStr}.pdf`);
    }

    return spk.ok && (voucher === null || voucher.ok);
  } catch {
    return false;
  }
}
