import { ConflictError, DomainError, ValidationError } from "@/lib/errors";
import {
  checkDeliveryNoteNumberExists,
  checkDeliveryOrderNumberExists,
} from "../work-orders.repository";
import type { Tx } from "../work-orders-repository-impl/types";

export function checkDisallowedFields(
  payload: Record<string, unknown>,
  status: "ongoing" | "ready_to_process" | "done",
  actorRole: "fieldman_1" | "fieldman_2" | "super_admin",
  editableFields: Record<
    "ongoing" | "ready_to_process" | "done",
    Record<"fieldman_1" | "fieldman_2" | "super_admin", Set<string>>
  >,
  deliveryOrderNumber: string | null = null,
): void {
  const allowed = new Set(editableFields[status][actorRole]);
  if (
    actorRole === "fieldman_2" &&
    status === "ready_to_process" &&
    (!deliveryOrderNumber || deliveryOrderNumber.trim() === "")
  ) {
    allowed.add("delivery_order_number");
  }

  const disallowedFields: string[] = [];
  for (const key of Object.keys(payload)) {
    if (payload[key] !== undefined && !allowed.has(key)) {
      disallowedFields.push(key);
    }
  }

  if (disallowedFields.length > 0) {
    throw new DomainError(
      "FORBIDDEN",
      "Anda tidak memiliki akses untuk tindakan ini",
      403,
      disallowedFields.map((f) => ({
        field: f,
        message: `Role ${actorRole} status ${status} tidak diizinkan mengedit field ini`,
      })),
    );
  }
}

export async function validateBusinessRules(
  workOrderId: string,
  payload: {
    delivery_note_number?: unknown;
    delivery_order_number?: unknown;
    order_type?: unknown;
  },
  currentWo: {
    deliveryOrderNumber: string | null;
    orderType: "trucking_material" | "trucking_only";
    material?: { id: string } | null;
  },
  normalizedDo: string | null,
  finalMaterialId: string | null,
  tx: Tx,
): Promise<void> {
  if (typeof payload.delivery_note_number === "string") {
    const noteExists = await checkDeliveryNoteNumberExists(
      payload.delivery_note_number,
      workOrderId,
      tx,
    );
    if (noteExists) {
      throw new ConflictError("DUPLICATE_DELIVERY_NOTE_NUMBER", "No. Surat Jalan sudah terpakai");
    }
  }

  if (payload.delivery_order_number !== undefined && normalizedDo !== null) {
    const orderExists = await checkDeliveryOrderNumberExists(normalizedDo, workOrderId, tx);
    if (orderExists) {
      throw new ConflictError("DUPLICATE_DELIVERY_ORDER_NUMBER", "No. DO sudah terpakai");
    }
  }

  const finalOrderType =
    typeof payload.order_type === "string" ? payload.order_type : currentWo.orderType;
  if (finalOrderType === "trucking_material") {
    const finalDoNumber =
      payload.delivery_order_number !== undefined ? normalizedDo : currentWo.deliveryOrderNumber;
    const validationDetails = [];
    if (!finalMaterialId || finalMaterialId.trim() === "") {
      validationDetails.push({
        field: "material_id",
        message: "Material harus diisi untuk jenis order Trucking & Material",
      });
    }
    if (!finalDoNumber || finalDoNumber.trim() === "") {
      validationDetails.push({
        field: "delivery_order_number",
        message: "No. DO harus diisi untuk jenis order Trucking & Material",
      });
    }
    if (validationDetails.length > 0) {
      throw new ValidationError("Data tidak valid", validationDetails);
    }
  }
}
