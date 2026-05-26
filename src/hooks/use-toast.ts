import { useContext, useMemo } from "react";
import { ToastContext } from "@/components/toast";

type Toast = {
  toast: {
    success: (msg: string) => void;
    error: (msg: string) => void;
  };
};

export function useToast(): Toast {
  const context = useContext(ToastContext);

  if (!context) {
    throw new Error("useToast harus digunakan di dalam ToastProvider");
  }

  const toastObj = useMemo(() => ({ toast: context }), [context]);
  return toastObj;
}
