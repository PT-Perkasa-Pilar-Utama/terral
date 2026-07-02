import { useCallback, useContext } from "react";
import { ToastContext } from "@/components/toast";

export type ErrorMap = Record<string, string>;

export function useMasterDataError(): (
  error: { code: string; message?: string },
  defaultMessage: string,
  errorMap?: ErrorMap,
) => { error: { code: string; message: string } } {
  const toast = useContext(ToastContext);

  return useCallback(
    (
      error: { code: string; message?: string },
      defaultMessage: string,
      errorMap: ErrorMap = {},
    ) => {
      let message: string;
      const forcedMessage = errorMap[error.code];
      if (forcedMessage) {
        message = forcedMessage;
      } else {
        message = error.message || defaultMessage;
      }
      toast?.error(message);
      return { error: { code: error.code || "UNKNOWN", message } };
    },
    [toast],
  );
}
