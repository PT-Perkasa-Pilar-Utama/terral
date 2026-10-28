export const MONTH_NAMES = [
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

export const DAY_NAMES = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];

// Jumlah hari inklusif (kedua ujung dihitung)
export const MAX_DATE_RANGE_DAYS = 62;
// Selisih maksimal (to - from) = 61
export const MAX_DATE_DIFF_DAYS = MAX_DATE_RANGE_DAYS - 1;

export function getTodayInJakarta(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(new Date());
}

export function getDefaultDateRange(referenceToday?: string): { dateFrom: string; dateTo: string } {
  const today = referenceToday ?? getTodayInJakarta();
  const yearMonth = today.slice(0, 7);
  return {
    dateFrom: `${yearMonth}-01`,
    dateTo: today,
  };
}

export function formatDisplayDate(dateStr: string): string {
  if (!dateStr) return "";
  const parts = dateStr.split("-");
  if (parts.length !== 3) return dateStr;
  const yyyy = parts[0] ?? "";
  const mm = parts[1] ?? "";
  const dd = parts[2] ?? "";
  const yy = yyyy.slice(-2);
  return `${dd}/${mm}/${yy}`;
}

export function toIsoDate(year: number, month: number, day: number): string {
  const mm = String(month + 1).padStart(2, "0");
  const dd = String(day).padStart(2, "0");
  return `${year}-${mm}-${dd}`;
}

export function parseYearMonth(
  dateStr?: string,
  fallbackDateStr?: string,
): { year: number; month: number } {
  const target = dateStr || fallbackDateStr || getTodayInJakarta();
  const parts = target.split("-");
  const y = Number(parts[0]);
  const m = Number(parts[1]);
  if (parts.length === 3 && !Number.isNaN(y) && !Number.isNaN(m) && m >= 1 && m <= 12) {
    return { year: y, month: m - 1 };
  }
  const now = new Date();
  return { year: now.getFullYear(), month: now.getMonth() };
}

export function calculateDaysBetween(fromStr: string, toStr: string): number {
  const [y1, m1, d1] = fromStr.split("-").map(Number);
  const [y2, m2, d2] = toStr.split("-").map(Number);
  if (
    y1 === undefined ||
    m1 === undefined ||
    d1 === undefined ||
    y2 === undefined ||
    m2 === undefined ||
    d2 === undefined
  ) {
    return 0;
  }
  const utc1 = Date.UTC(y1, m1 - 1, d1);
  const utc2 = Date.UTC(y2, m2 - 1, d2);
  return Math.round((utc2 - utc1) / (1000 * 60 * 60 * 24));
}

export function getEarliestSelectableDate(referenceToday?: string): string {
  const todayStr = referenceToday ?? getTodayInJakarta();
  const [y, m, d] = todayStr.split("-").map(Number);
  if (y === undefined || m === undefined || d === undefined) {
    return todayStr;
  }
  const date = new Date(Date.UTC(y, m - 1, d));
  date.setUTCDate(date.getUTCDate() - MAX_DATE_DIFF_DAYS);
  return toIsoDate(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
}

export function isDateDisabled(dateStr: string, referenceToday?: string): boolean {
  const todayStr = referenceToday ?? getTodayInJakarta();
  const minDateStr = getEarliestSelectableDate(todayStr);
  return dateStr < minDateStr || dateStr > todayStr;
}

export function validateDateRange(
  fromStr: string,
  toStr: string,
  referenceToday?: string,
): string | null {
  if (!fromStr || !toStr) return null;
  const days = calculateDaysBetween(fromStr, toStr);
  if (days < 0) {
    return "Tanggal akhir tidak boleh lebih awal dari tanggal awal";
  }
  if (days > MAX_DATE_DIFF_DAYS) {
    return "Rentang tanggal maksimal adalah 62 hari";
  }
  const todayStr = referenceToday ?? getTodayInJakarta();
  const daysFromToday = calculateDaysBetween(fromStr, todayStr);
  if (daysFromToday > MAX_DATE_DIFF_DAYS) {
    return "Tanggal awal tidak boleh lebih dari 62 hari yang lalu";
  }
  return null;
}
