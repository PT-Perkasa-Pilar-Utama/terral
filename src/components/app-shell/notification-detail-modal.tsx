import type { JSX } from "react";
import Button from "@/components/button";
import type { AppNotification } from "@/lib/local-notifications";

type NotificationDetailModalProps = {
  notification: AppNotification | null;
  onClose: () => void;
};

// Shared by the header row and every data row so their columns always line up.
const ROW_GRID =
  "grid grid-cols-[48px_72px_1fr] sm:grid-cols-[64px_96px_1fr] items-center gap-x-2 sm:gap-x-4";

export function NotificationDetailModal({
  notification,
  onClose,
}: NotificationDetailModalProps): JSX.Element | null {
  if (notification === null) return null;
  const rows = notification.details ?? [];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/20 animate-fade-in"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="notification-detail-title"
        className="bg-white rounded-lg shadow-xl w-full max-w-2xl max-h-[80vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-4 sm:p-6 border-b border-gray-200">
          <h2 id="notification-detail-title" className="text-base font-bold text-slate-800">
            {notification.title}
          </h2>
          <p className="text-sm text-gray-600 mt-1">{notification.body}</p>
        </div>

        <div className="flex flex-1 flex-col overflow-hidden">
          <div
            className={`${ROW_GRID} border-b border-gray-200 px-4 sm:px-6 py-3 sm:py-4 text-xs font-semibold uppercase text-slate-500`}
          >
            <span className="text-center">No. Baris</span>
            <span className="text-center">Kolom</span>
            <span>Pesan Kesalahan</span>
          </div>
          <div className="flex-1 overflow-y-auto px-4 sm:px-6">
            {rows.map((row, index) => (
              <div
                key={`${index}-${row.row ?? ""}`}
                className={`${ROW_GRID} border-b border-gray-100 py-2 text-sm`}
              >
                <span className="text-center">{row.row ?? "-"}</span>
                <span className="text-center">{row.field ?? row.key ?? "-"}</span>
                <span>{row.message}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="p-4 border-t border-gray-200 flex justify-end">
          <Button variant="outline" onClick={onClose} className="text-sm">
            Tutup
          </Button>
        </div>
      </div>
    </div>
  );
}
