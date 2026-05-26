import { ConflictError } from "@/lib/errors";
import {
  checkDeliveryNoteNumberExists,
  checkDeliveryOrderNumberExists,
} from "../work-orders.repository";
import type { CheckDuplicateRequest } from "./check-duplicate.schema";

export type CheckDuplicateServiceInput = CheckDuplicateRequest;

export type CheckDuplicateServiceOutput = {
  delivery_note_number: string;
  delivery_order_number: string | null;
  is_duplicate_delivery_note: boolean;
  is_duplicate_delivery_order: boolean;
};

/**
 * Service to check if delivery note number and/or delivery order number already exists.
 * Throws ConflictError if duplicates are found to match the standard behavior during creation/edit,
 * otherwise returns a success status indicator.
 */
export async function checkDuplicateService(
  input: CheckDuplicateServiceInput,
): Promise<CheckDuplicateServiceOutput> {
  const noteExists = await checkDeliveryNoteNumberExists(
    input.delivery_note_number,
    input.exclude_work_order_id ?? undefined,
  );
  const normalizedDoNumber =
    input.delivery_order_number && input.delivery_order_number.trim() !== ""
      ? input.delivery_order_number
      : null;

  const orderExists = normalizedDoNumber
    ? await checkDeliveryOrderNumberExists(
        normalizedDoNumber,
        input.exclude_work_order_id ?? undefined,
      )
    : false;

  if (noteExists && orderExists) {
    throw new ConflictError("DUPLICATE_ENTRY", "No. Surat Jalan dan No. DO sudah terpakai");
  }
  if (noteExists) {
    throw new ConflictError("DUPLICATE_DELIVERY_NOTE_NUMBER", "No. Surat Jalan sudah terpakai");
  }
  if (orderExists) {
    throw new ConflictError("DUPLICATE_DELIVERY_ORDER_NUMBER", "No. DO sudah terpakai");
  }

  return {
    delivery_note_number: input.delivery_note_number,
    delivery_order_number: input.delivery_order_number ?? null,
    is_duplicate_delivery_note: false,
    is_duplicate_delivery_order: false,
  };
}
