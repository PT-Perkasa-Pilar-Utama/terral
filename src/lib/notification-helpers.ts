// Captures the raw `details` of an INVALID_IMPORT_DATA response into the
// notification bell so the user can reopen the full error table later.
//
// `rawDetails` is deliberately `unknown`: ApiFailure.details is typed without
// `row`/`key`, but the backend import services emit { row, key, field?, message }
// at runtime, so the guard below re-narrows to recover them.

import type { NewNotification } from "@/contexts/notification-context";
import type { NotificationDetail } from "@/lib/local-notifications";

// Keeps one huge import from blowing the localStorage quota.
export const MAX_NOTIFICATION_DETAILS = 100;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function toDetail(value: unknown): NotificationDetail | null {
  if (!isRecord(value) || typeof value.message !== "string") return null;
  const detail: NotificationDetail = { message: value.message };
  if (typeof value.row === "number") detail.row = value.row;
  if (typeof value.field === "string") detail.field = value.field;
  if (typeof value.key === "string") detail.key = value.key;
  return detail;
}

export function notifyImportError(
  addNotification: (input: NewNotification) => void,
  moduleName: string,
  rawDetails: unknown,
): void {
  if (!Array.isArray(rawDetails)) return;

  const all: NotificationDetail[] = [];
  for (const item of rawDetails) {
    const detail = toDetail(item);
    if (detail !== null) all.push(detail);
  }
  if (all.length === 0) return;

  const truncated = all.length > MAX_NOTIFICATION_DETAILS;
  addNotification({
    title: `Import ${moduleName} gagal`,
    body: truncated
      ? `${all.length} kesalahan ditemukan (menampilkan ${MAX_NOTIFICATION_DETAILS} pertama).`
      : `${all.length} kesalahan ditemukan pada file import.`,
    type: "import_error",
    details: all.slice(0, MAX_NOTIFICATION_DETAILS),
  });
}
