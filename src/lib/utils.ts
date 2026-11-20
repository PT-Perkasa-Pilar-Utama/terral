export function formatDate(isoStr: string | null, withDay = true): string {
  if (!isoStr) return "";

  const d = new Date(isoStr);

  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const yyyy = d.getFullYear();

  if (!withDay) {
    return `${dd}-${mm}-${yyyy}`;
  }

  const days = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];
  const day = days[d.getDay()];

  return `${day}, ${dd}-${mm}-${yyyy}`;
}

export function formatDisplayDateIndo(isoStr: string | null): string {
  if (!isoStr) return "";

  const d = new Date(isoStr);
  const dd = String(d.getDate());
  const months = [
    "Januari",
    "Februari",
    "Maret",
    "April",
    "Mei",
    "Juni",
    "Juli",
    "Agustus",
    "September",
    "Oktober",
    "November",
    "Desember",
  ];
  const mm = months[d.getMonth()];
  const yyyy = d.getFullYear();

  return `${dd} ${mm} ${yyyy}`;
}

export function formatCurrency(amount: number): string {
  return `Rp ${amount.toLocaleString("id-ID")}`;
}

export function truncateUuid(uuid: string, length = 18): string {
  return uuid.slice(0, length).toUpperCase();
}

export function formatTime(isoStr: string | null): string {
  if (!isoStr) return "";
  const d = new Date(isoStr);
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

export function formatDateTime(isoStr: string | null): string {
  if (!isoStr) return "-";
  return `${formatDate(isoStr, false)} ${formatTime(isoStr)}`;
}

export function stripDeletedSuffix(value: string): string;
export function stripDeletedSuffix(value: null): null;
export function stripDeletedSuffix(value: undefined): undefined;
export function stripDeletedSuffix(value: string | null | undefined): string | null | undefined;
export function stripDeletedSuffix(value: string | null | undefined): string | null | undefined {
  if (!value) return value;
  return value.replace(/_d_[a-z0-9]+$/, "");
}

// Indonesian relative time for the notification dropdown. `now` is injectable
// so tests do not depend on the wall clock.
export function formatRelativeTime(isoStr: string, now: Date = new Date()): string {
  const then = new Date(isoStr);
  if (Number.isNaN(then.getTime())) return "";

  const diffMs = now.getTime() - then.getTime();
  const minutes = Math.floor(diffMs / 60_000);
  if (minutes < 1) return "Baru saja"; // also covers small clock skew (future dates)
  if (minutes < 60) return `${minutes} mnt lalu`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} jam lalu`;
  if (hours < 48) return "Kemarin";

  const days = Math.floor(hours / 24);
  if (days < 7) return `${days} hari lalu`;

  return formatDate(isoStr, false);
}

/**
 * Tokenize a search query by splitting on whitespace, lowercasing,
 * discarding empty strings, and capping at maxTokens (default 10).
 * Returns an empty array if query has no tokens.
 */
export function tokenizeSearch(query: string, maxTokens = 10): string[] {
  if (!query) return [];
  const trimmed = query.trim().toLowerCase();
  if (!trimmed) return [];
  return trimmed
    .split(/\s+/)
    .filter((token) => token.length > 0)
    .slice(0, maxTokens);
}

// YYYY-MM-DD in Asia/Jakarta. Example: 2026-01-10 -> "2026-01-10".
export function todayJakarta(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(now);
}
