import type { FieldValues, Path, UseFormSetError } from "react-hook-form";

type ApiError = {
  code: string;
  message: string;
  details?: ReadonlyArray<{
    field: string;
    message: string;
  }>;
};

export function mapApiErrorToFormErrors<T extends FieldValues>(
  error: ApiError,
  setError: UseFormSetError<T>,
  defaultFallback?: () => void,
): void {
  if (error.code === "DUPLICATE_DELIVERY_NOTE_NUMBER") {
    setError("delivery_note_number" as Path<T>, {
      type: "server",
      message: "No. Surat Jalan sudah terpakai",
    });
  } else if (error.code === "DUPLICATE_DELIVERY_ORDER_NUMBER") {
    setError("delivery_order_number" as Path<T>, {
      type: "server",
      message: "No. DO sudah terpakai",
    });
  } else if (error.code === "DUPLICATE_ENTRY") {
    setError("delivery_note_number" as Path<T>, {
      type: "server",
      message: "No. Surat Jalan dan No. DO sudah terpakai",
    });

    setError("delivery_order_number" as Path<T>, {
      type: "server",
      message: "No. Surat Jalan dan No. DO sudah terpakai",
    });
  } else if (error.code === "VALIDATION_ERROR" && error.details) {
    error.details.forEach((detail): void => {
      setError(detail.field as Path<T>, {
        type: "server",
        message: detail.message,
      });
    });
  } else {
    defaultFallback?.();
  }
}
