import { useContext, useMemo } from "react";
import { ToastContext } from "@/components/toast";

type Toast = {
  toast: {
    success: (msg: string, duration?: number) => void;
    error: (msg: string, duration?: number) => void;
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
