// Helpers used only by materials.presenter.ts. Kept local to this feature
// (not in `lib/`) since they're not meant to be shared with other
// master-data presenters (customers, locations, ...).

const ALLOWED_EXCEL_MIME_TYPES = [
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/vnd.ms-excel",
];
const ALLOWED_EXCEL_EXTENSIONS = [".xlsx", ".xls"];
export const MAX_EXCEL_FILE_SIZE_BYTES = 5 * 1024 * 1024;

export type ExcelFileValidationResult = { ok: true } | { ok: false; message: string };

/** Validates an uploaded file against the materials import contract. */
export function validateExcelFile(file: File): ExcelFileValidationResult {
  const ext = file.name.slice(file.name.lastIndexOf(".")).toLowerCase();

  if (!ALLOWED_EXCEL_MIME_TYPES.includes(file.type) && !ALLOWED_EXCEL_EXTENSIONS.includes(ext)) {
    return { ok: false, message: "File harus memiliki format Excel" };
  }

  if (file.size > MAX_EXCEL_FILE_SIZE_BYTES) {
    return { ok: false, message: "File Maksimal memiliki ukuran 5 MB" };
  }

  return { ok: true };
}

/** Triggers a browser download for a Blob response (template/export). */
export function downloadBlob(blob: Blob, filename: string): void {
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  window.URL.revokeObjectURL(url);
}

export function formatImportDuplicateError(details: unknown): string {
  const rows = Array.isArray(details)
    ? details.filter(
        (d): d is { row: number } =>
          typeof d === "object" &&
          d !== null &&
          "row" in d &&
          typeof (d as { row: unknown }).row === "number",
      )
    : [];
  const locations = rows.map((d) => `Baris ${d.row}`).join(", ") || "-";
  return `File gagal tersimpan. Terdapat ${rows.length} data duplikat. Data duplikat di ${locations}.`;
}
