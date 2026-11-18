// localStorage helpers for the topbar notification bell.
//
// Key format: terral:notifications:<user_id>
//   - One key per user so a shared workstation does not leak notifications.
//   - Capped at the newest MAX_STORED_NOTIFICATIONS entries (newest first).
//   - Never store tokens or other credentials here.

export const NOTIFICATION_KEY_PREFIX = "terral:notifications:";
export const MAX_STORED_NOTIFICATIONS = 50;

export type NotificationType = "import_error" | "info" | "warning";

export type NotificationDetail = {
  row?: number;
  field?: string;
  key?: string;
  message: string;
};

export type AppNotification = {
  id: string;
  title: string;
  body: string;
  details?: NotificationDetail[];
  type: NotificationType;
  createdAt: string;
  isRead: boolean;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isDetail(value: unknown): value is NotificationDetail {
  if (!isRecord(value)) return false;
  return (
    typeof value.message === "string" &&
    (value.row === undefined || typeof value.row === "number") &&
    (value.field === undefined || typeof value.field === "string") &&
    (value.key === undefined || typeof value.key === "string")
  );
}

function isNotificationType(value: unknown): value is NotificationType {
  return value === "import_error" || value === "info" || value === "warning";
}

function isNotification(value: unknown): value is AppNotification {
  if (!isRecord(value)) return false;
  const detailsOk =
    value.details === undefined || (Array.isArray(value.details) && value.details.every(isDetail));
  return (
    typeof value.id === "string" &&
    typeof value.title === "string" &&
    typeof value.body === "string" &&
    isNotificationType(value.type) &&
    typeof value.createdAt === "string" &&
    typeof value.isRead === "boolean" &&
    detailsOk
  );
}

export function notificationKey(userId: string): string {
  return `${NOTIFICATION_KEY_PREFIX}${userId}`;
}

// Read stored notifications (newest first). Corrupt JSON or malformed entries
// are dropped. Never throws.
export function readNotifications(userId: string): AppNotification[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(notificationKey(userId));
    if (raw === null) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isNotification);
  } catch {
    return [];
  }
}

// Persist the newest MAX_STORED_NOTIFICATIONS entries. No-op on the server.
export function saveNotifications(userId: string, items: AppNotification[]): void {
  if (typeof window === "undefined") return;
  try {
    const capped = items.slice(0, MAX_STORED_NOTIFICATIONS);
    window.localStorage.setItem(notificationKey(userId), JSON.stringify(capped));
  } catch {
    // Quota exceeded or storage disabled: notifications are best-effort.
  }
}

// Called on logout.
export function clearAllNotificationsFor(userId: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(notificationKey(userId));
  } catch {
    // Storage disabled: nothing to clear.
  }
}
