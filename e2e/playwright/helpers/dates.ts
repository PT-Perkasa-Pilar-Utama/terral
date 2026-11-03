export const JAKARTA_TIME_ZONE = "Asia/Jakarta";
export const MAX_DATE_DIFF_DAYS = 61;

const MS_PER_DAY = 86_400_000;
const MONTHS_PER_YEAR = 12;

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
] as const;

/** Today's date (YYYY-MM-DD) in Asia/Jakarta, the same clock the app and API use. */
export function todayInJakarta(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: JAKARTA_TIME_ZONE }).format(new Date());
}

export function addDays(iso: string, days: number): string {
  const shifted = Date.parse(`${iso}T00:00:00Z`) + days * MS_PER_DAY;
  return new Date(shifted).toISOString().slice(0, 10);
}

export function firstOfMonth(iso: string): string {
  return `${iso.slice(0, 7)}-01`;
}

/** 2026-10-13 -> 13/10/26, the format shown in the date-range trigger. */
export function toDisplayDate(iso: string): string {
  return `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(2, 4)}`;
}

export function toRangeText(from: string, to: string): string {
  return `${toDisplayDate(from)} - ${toDisplayDate(to)}`;
}

/** Absolute month number so two months can be compared and stepped between. */
export function monthNumberOf(iso: string): number {
  return Number(iso.slice(0, 4)) * MONTHS_PER_YEAR + Number(iso.slice(5, 7)) - 1;
}

/** "Oktober 2026" -> absolute month number, or NaN when the label is malformed. */
export function monthNumberFromLabel(label: string): number {
  const [name = "", year = ""] = label.trim().split(/\s+/);
  const monthIndex = MONTH_NAMES.findIndex((month) => month === name);
  if (monthIndex < 0) return Number.NaN;
  return Number(year) * MONTHS_PER_YEAR + monthIndex;
}

export function toMonthLabel(iso: string): string {
  const monthName = MONTH_NAMES[Number(iso.slice(5, 7)) - 1] ?? "";
  return `${monthName} ${iso.slice(0, 4)}`;
}
