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

export function parseYearMonth(dateStr: string): { year: number; month: number } {
  if (dateStr) {
    const parts = dateStr.split("-");
    const y = Number(parts[0]);
    const m = Number(parts[1]);
    if (parts.length === 3 && !isNaN(y) && !isNaN(m)) {
      return { year: y, month: m - 1 };
    }
  }
  const now = new Date();
  return { year: now.getFullYear(), month: now.getMonth() };
}

export function toIsoDate(year: number, month: number, day: number): string {
  const mm = String(month + 1).padStart(2, "0");
  const dd = String(day).padStart(2, "0");
  return `${year}-${mm}-${dd}`;
}

export const MAX_DATE_RANGE_DAYS = 62;

export function diffInDays(dateFrom: string, dateTo: string): number {
  const start = new Date(dateFrom);
  const end = new Date(dateTo);
  const diffMs = Math.abs(end.getTime() - start.getTime());
  return Math.ceil(diffMs / (1000 * 60 * 60 * 24));
}
