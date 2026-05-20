import type { UseFormSetError } from "react-hook-form";
import type { CreateWorkOrderRequest } from "@/modules/work-orders/create/create.schema";

type CreateWorkOrderField = "delivery_note_number" | "delivery_order_number";

type ApiError = {
  code: string;
  message: string;
  details?: ReadonlyArray<{
    field: string;
    message: string;
  }>;
};

function isCreateWorkOrderField(field: string): field is CreateWorkOrderField {
  return field === "delivery_note_number" || field === "delivery_order_number";
}

export function mapApiErrorToFormErrors(
  error: ApiError,
  setError: UseFormSetError<CreateWorkOrderRequest>,
  defaultFallback?: () => void,
): void {
  if (error.code === "DUPLICATE_DELIVERY_NOTE_NUMBER") {
    setError("delivery_note_number", {
      type: "server",
      message: "No. Surat Jalan sudah terpakai",
    });
  } else if (error.code === "DUPLICATE_DELIVERY_ORDER_NUMBER") {
    setError("delivery_order_number", {
      type: "server",
      message: "No. DO sudah terpakai",
    });
  } else if (error.code === "DUPLICATE_ENTRY") {
    setError("delivery_note_number", {
      type: "server",
      message: "No. Surat Jalan dan No. DO sudah terpakai",
    });

    setError("delivery_order_number", {
      type: "server",
      message: "No. Surat Jalan dan No. DO sudah terpakai",
    });
  } else if (error.code === "VALIDATION_ERROR" && error.details) {
    error.details.forEach((detail): void => {
      if (!isCreateWorkOrderField(detail.field)) {
        return;
      }

      setError(detail.field, {
        type: "server",
        message: detail.message,
      });
    });
  } else {
    defaultFallback?.();
  }
}
