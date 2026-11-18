import type { JSX } from "react";
import Button from "@/components/button";
import type { AppNotification } from "@/lib/local-notifications";

type NotificationDetailModalProps = {
  notification: AppNotification | null;
  onClose: () => void;
};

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
        <div className="p-6 border-b border-gray-100">
          <h2 id="notification-detail-title" className="text-base font-bold text-slate-800">
            {notification.title}
          </h2>
          <p className="text-sm text-gray-600 mt-1">{notification.body}</p>
        </div>

        <div className="overflow-auto px-6 py-4">
          <table className="w-full text-sm text-left">
            <thead className="text-xs uppercase text-slate-500">
              <tr>
                <th className="py-2 pr-4 font-semibold">No. Baris</th>
                <th className="py-2 pr-4 font-semibold">Kolom</th>
                <th className="py-2 font-semibold">Pesan Kesalahan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {rows.map((row, index) => (
                <tr key={`${index}-${row.row ?? ""}`}>
                  <td className="py-2 pr-4 align-top">{row.row ?? "-"}</td>
                  <td className="py-2 pr-4 align-top">{row.field ?? row.key ?? "-"}</td>
                  <td className="py-2 align-top">{row.message}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="p-4 border-t border-gray-100 flex justify-end">
          <Button variant="outline" onClick={onClose} className="text-sm">
            Tutup
          </Button>
        </div>
      </div>
    </div>
  );
}
