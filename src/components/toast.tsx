"use client";

import type { JSX, ReactNode } from "react";
import { createContext, useState, useCallback, useMemo, useEffect } from "react";
import { CheckCircle, AlertCircle, X } from "lucide-react";

export type ToastType = "success" | "error";

export type ToastMessage = {
  id: string;
  type: ToastType;
  message: string;
  duration?: number;
};

export type ToastContextType = {
  success: (msg: string, duration?: number) => void;
  error: (msg: string, duration?: number) => void;
};

export const ToastContext = createContext<ToastContextType | null>(null);

function NotificationItem({
  notification,
  onDismiss,
}: {
  notification: ToastMessage;
  onDismiss: () => void;
}): JSX.Element {
  useEffect(() => {
    const duration = notification.duration ?? (notification.type === "error" ? 5000 : 4000);
    const timer = setTimeout(() => {
      onDismiss();
    }, duration);
    return () => clearTimeout(timer);
  }, [onDismiss, notification.type, notification.duration]);

  return (
    <div
      className={`animate-slide-down w-full lg:w-auto inline-flex items-center gap-2.5 px-4 py-3.5 rounded text-sm font-medium shadow-md pointer-events-auto ${
        notification.type === "success"
          ? "bg-green-50 text-green-700 border border-green-200"
          : "bg-red-50 text-red-600 border border-red-200"
      }`}
    >
      {notification.type === "success" ? (
        <CheckCircle size={16} className="text-green-600 shrink-0" />
      ) : (
        <AlertCircle size={16} className="text-red-500 shrink-0" />
      )}
      <span className="flex-1 -translate-y-px">{notification.message}</span>
      <button
        type="button"
        onClick={onDismiss}
        className={`ml-1.5 transition-opacity hover:opacity-70 shrink-0 ${
          notification.type === "success" ? "text-green-500" : "text-red-400"
        }`}
        aria-label="Tutup notifikasi"
      >
        <X size={16} />
      </button>
    </div>
  );
}

export function ToastProvider({ children }: { children: ReactNode }): JSX.Element {
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const addToast = useCallback((type: ToastType, message: string, duration?: number) => {
    setToasts((prev) => {
      // De-duplicate: remove existing toast with same message
      const filtered = prev.filter((t) => t.message !== message);
      const id = Math.random().toString(36).substring(2, 9);
      const newItem: ToastMessage =
        duration !== undefined ? { id, type, message, duration } : { id, type, message };
      const withNew = [...filtered, newItem];
      return withNew.slice(-5);
    });
  }, []);

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const success = useCallback(
    (msg: string, duration?: number) => addToast("success", msg, duration),
    [addToast],
  );
  const error = useCallback(
    (msg: string, duration?: number) => {
      const isImportError =
        msg.toLowerCase().includes("file") ||
        msg.toLowerCase().includes("baris") ||
        msg.toLowerCase().includes("kolom");
      const finalDuration = duration ?? (isImportError ? 10000 : 5000);
      addToast("error", msg, finalDuration);
    },
    [addToast],
  );

  const contextValue = useMemo(() => ({ success, error }), [success, error]);

  return (
    <ToastContext.Provider value={contextValue}>
      {children}

      <div className="fixed top-17.5 right-8 z-99999 flex flex-col gap-2 pointer-events-none items-end max-w-sm w-full px-4 sm:px-0">
        {toasts.map((t) => (
          <NotificationItem key={t.id} notification={t} onDismiss={() => removeToast(t.id)} />
        ))}
      </div>
    </ToastContext.Provider>
  );
}
