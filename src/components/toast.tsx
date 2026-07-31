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
    const duration = notification.duration ?? 4000;
    const timer = setTimeout(() => {
      onDismiss();
    }, duration);
    return () => clearTimeout(timer);
  }, [onDismiss, notification.duration]);

  return (
    <div
      className={`animate-slide-down w-auto max-w-[90vw] sm:max-w-md inline-flex items-start gap-2.5 px-4 py-3.5 rounded text-sm font-medium shadow-md pointer-events-auto ${
        notification.type === "success"
          ? "bg-green-50 text-green-700 border border-green-200"
          : "bg-red-50 text-red-600 border border-red-200"
      }`}
    >
      {notification.type === "success" ? (
        <CheckCircle size={16} className="text-green-600 shrink-0 mt-0.5" />
      ) : (
        <AlertCircle size={16} className="text-red-500 shrink-0 mt-0.5" />
      )}
      <span className="flex-1 -translate-y-px whitespace-pre-line leading-relaxed">
        {notification.message}
      </span>
      <button
        type="button"
        onClick={onDismiss}
        className={`ml-1.5 mt-0.5 transition-opacity hover:opacity-70 shrink-0 ${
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
      const id = Math.random().toString(36).substring(2, 9);
      const newToast: ToastMessage = { id, type, message };
      if (duration !== undefined) {
        newToast.duration = duration;
      }

      const filteredToasts = prev.filter((t) => !(t.message === message && t.type === type));
      return [...filteredToasts, newToast];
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
    (msg: string, duration?: number) => addToast("error", msg, duration),
    [addToast],
  );

  const contextValue = useMemo(() => ({ success, error }), [success, error]);

  return (
    <ToastContext.Provider value={contextValue}>
      {children}

      <div className="fixed top-16 right-4 sm:top-17.5 sm:right-8 z-99999 flex flex-col gap-2 pointer-events-none items-end">
        {toasts.map((t) => (
          <NotificationItem key={t.id} notification={t} onDismiss={() => removeToast(t.id)} />
        ))}
      </div>
    </ToastContext.Provider>
  );
}
