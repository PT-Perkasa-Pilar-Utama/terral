import { ValidationError } from "@/lib/errors";

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const MS_PER_DAY = 24 * 60 * 60 * 1000;
const MONTHS_PER_YEAR = 12;
const DAYS_PER_MONTH_MAX = 31;
export const REPORT_MAX_WINDOW_DAYS = 62;

export function getTodayInJakarta(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(new Date());
}

export function parseUtcDate(dateStr: string): Date {
  const parts = dateStr.split("-").map((v) => Number.parseInt(v, 10));
  const year = parts[0];
  const month = parts[1];
  const day = parts[2];

  if (
    year === undefined ||
    month === undefined ||
    day === undefined ||
    Number.isNaN(year) ||
    Number.isNaN(month) ||
    Number.isNaN(day) ||
    month < 1 ||
    month > MONTHS_PER_YEAR ||
    day < 1 ||
    day > DAYS_PER_MONTH_MAX
  ) {
    throw new ValidationError("Format tanggal tidak valid (harus YYYY-MM-DD)");
  }

  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    throw new ValidationError("Nilai tanggal kalender tidak valid");
  }

  return date;
}

export function daysBetween(fromStr: string, toStr: string): number {
  const from = parseUtcDate(fromStr);
  const to = parseUtcDate(toStr);
  const diffMs = to.getTime() - from.getTime();
  return Math.round(diffMs / MS_PER_DAY);
}

/**
 * Validates the 62-day reporting date window against Asia/Jakarta calendar.
 * Throws ValidationError matching AC-R03.05 and reporting specs if invalid.
 */
export function validateDateWindow(
  dateFrom: string,
  dateTo: string,
  referenceToday: string = getTodayInJakarta(),
): void {
  if (!DATE_REGEX.test(dateFrom) || !DATE_REGEX.test(dateTo)) {
    throw new ValidationError("Format tanggal tidak valid (harus YYYY-MM-DD)");
  }

  parseUtcDate(dateFrom);
  parseUtcDate(dateTo);

  const spanDays = daysBetween(dateFrom, dateTo);
  if (spanDays < 0) {
    throw new ValidationError("Tanggal akhir tidak boleh lebih awal dari tanggal awal");
  }

  if (spanDays > REPORT_MAX_WINDOW_DAYS) {
    throw new ValidationError(`Rentang tanggal maksimal ${REPORT_MAX_WINDOW_DAYS} hari`);
  }

  // The date picker only enables the last 62 days, so a window cannot end in the future.
  if (daysBetween(referenceToday, dateTo) > 0) {
    throw new ValidationError("Tanggal akhir tidak boleh melebihi hari ini");
  }

  const daysFromToday = daysBetween(dateFrom, referenceToday);
  if (daysFromToday > REPORT_MAX_WINDOW_DAYS) {
    throw new ValidationError(
      `Tanggal awal tidak boleh lebih dari ${REPORT_MAX_WINDOW_DAYS} hari yang lalu`,
    );
  }
}
