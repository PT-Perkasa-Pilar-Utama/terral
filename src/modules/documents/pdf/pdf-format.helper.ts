import { PageSizes } from "pdf-lib";

export const A5_PORTRAIT_SIZE: [number, number] = [PageSizes.A5[0], PageSizes.A5[1]];
export const A5_LANDSCAPE_SIZE: [number, number] = [PageSizes.A5[1], PageSizes.A5[0]];

/**
 * Normalizes strings into WinAnsi-safe ASCII/Latin-1 characters supported by StandardFonts.
 */
export function sanitizePdfText(value: string): string {
  return value
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/[^\x20-\x7E\xA0-\xFF]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Formats ISO/date string into DD-MM-YYYY.
 */
export function formatPdfDateDDMMYYYY(dateString: string): string {
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) {
    return sanitizePdfText(dateString);
  }
  const day = String(date.getDate()).padStart(2, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const year = date.getFullYear();
  return `${day}-${month}-${year}`;
}

/**
 * Formats currency into Indonesian Rupiah print notation (Rp. X,XXX.-).
 */
export function formatPdfRupiah(amount: number): string {
  const rounded = Math.round(Number.isFinite(amount) ? amount : 0);
  return `Rp. ${rounded.toLocaleString("en-US")}.-`;
}

/**
 * Sanitizes filename components for safe Content-Disposition headers.
 */
export function sanitizeFilenameSegment(value: string, fallback = "UNKNOWN"): string {
  const cleaned = value
    .trim()
    .replace(/[^A-Za-z0-9._-]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return cleaned.length > 0 ? cleaned : fallback;
}
