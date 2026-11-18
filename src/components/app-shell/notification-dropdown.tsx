import type { JSX } from "react";
import { formatRelativeTime } from "@/lib/utils";
import type { AppNotification } from "@/lib/local-notifications";

type NotificationDropdownProps = {
  isOpen: boolean;
  items: AppNotification[];
  unreadCount: number;
  onItemClick: (item: AppNotification) => void;
  onMarkAllAsRead: () => void;
};

export default function NotificationDropdown({
  isOpen,
  items,
  unreadCount,
  onItemClick,
  onMarkAllAsRead,
}: NotificationDropdownProps): JSX.Element {
  return (
    <div
      className={`fixed inset-x-2 top-16 mt-0 w-auto sm:absolute sm:inset-x-auto sm:right-0 sm:top-12 sm:mt-1 sm:w-80 rounded-md border border-divider bg-white shadow-lg z-50 overflow-hidden transform transition-all duration-200 origin-top-right ${
        isOpen
          ? "scale-100 opacity-100 pointer-events-auto"
          : "scale-95 opacity-0 pointer-events-none"
      }`}
    >
      <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
        <h3 className="font-semibold text-slate-800 text-sm">Notifikasi</h3>
        {unreadCount > 0 && (
          <button
            type="button"
            onClick={onMarkAllAsRead}
            className="text-xs font-medium text-primary hover:underline cursor-pointer"
          >
            Tandai Semua Terbaca
          </button>
        )}
      </div>

      {items.length === 0 ? (
        <div className="p-8 text-center text-gray-500 text-sm">Belum ada notifikasi baru.</div>
      ) : (
        <ul className="max-h-80 overflow-y-auto divide-y divide-gray-100">
          {items.map((item) => (
            <li key={item.id}>
              <button
                type="button"
                onClick={() => onItemClick(item)}
                className={`w-full text-left px-4 py-3 hover:bg-slate-50 transition-colors cursor-pointer border-l-4 ${
                  item.isRead ? "border-transparent" : "border-primary bg-slate-50"
                }`}
              >
                <p className="text-sm font-semibold text-slate-800">{item.title}</p>
                <p className="text-xs text-slate-600 mt-0.5">{item.body}</p>
                <p className="text-[11px] text-slate-400 mt-1">
                  {formatRelativeTime(item.createdAt)}
                </p>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
