/**
 * Helper utilitas tanggal modul Reporting (Asia/Jakarta)
 */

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

export const DAY_NAMES = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];

export const MAX_DATE_RANGE_DAYS = 62;

export function getJakartaTodayString(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(new Date());
}

export function getJakartaDate(): Date {
  const parts = getJakartaTodayString().split("-").map(Number);
  const yyyy = parts[0] ?? 2026;
  const mm = parts[1] ?? 1;
  const dd = parts[2] ?? 1;
  return new Date(yyyy, mm - 1, dd);
}

export function formatDateInput(d: Date): string {
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

export function formatDisplayDate(dateStr: string): string {
  if (!dateStr) return "";
  const parts = dateStr.split("-");
  if (parts.length !== 3) return dateStr;
  const yyyy = parts[0] ?? "";
  const mm = parts[1] ?? "";
  const dd = parts[2] ?? "";
  return `${dd}/${mm}/${yyyy.slice(-2)}`;
}

export function getDefaultReportingDateRange(): { dateFrom: string; dateTo: string } {
  const today = getJakartaDate();
  const firstDayOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
  return {
    dateFrom: formatDateInput(firstDayOfMonth),
    dateTo: formatDateInput(today),
  };
}

export function getReportingDateBounds(): {
  minAllowedDate: string;
  maxAllowedDate: string;
} {
  const today = getJakartaDate();
  const minAllowed = new Date(today);
  minAllowed.setDate(minAllowed.getDate() - MAX_DATE_RANGE_DAYS);

  return {
    minAllowedDate: formatDateInput(minAllowed),
    maxAllowedDate: formatDateInput(today),
  };
}

export function validateDateRange(dateFrom: string, dateTo: string): string | null {
  if (!dateFrom || !dateTo) return null;
  if (dateTo < dateFrom) {
    return "Tanggal akhir tidak boleh lebih awal dari tanggal awal";
  }

  const start = new Date(dateFrom);
  const end = new Date(dateTo);
  const diffDays = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));

  if (diffDays > MAX_DATE_RANGE_DAYS) {
    return `Rentang tanggal maksimal adalah ${MAX_DATE_RANGE_DAYS} hari`;
  }

  return null;
}
