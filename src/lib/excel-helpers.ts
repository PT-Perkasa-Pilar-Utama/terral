const ALLOWED_EXCEL_MIME_TYPES = [
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/vnd.ms-excel",
];
const ALLOWED_EXCEL_EXTENSIONS = [".xlsx", ".xls"];
export const MAX_EXCEL_FILE_SIZE_BYTES = 5 * 1024 * 1024;

export type ExcelFileValidationResult = { ok: true } | { ok: false; message: string };

/** Validates an uploaded file against the excel import contract. */
export function validateExcelFile(file: File): ExcelFileValidationResult {
  const ext = file.name.slice(file.name.lastIndexOf(".")).toLowerCase();

  if (!ALLOWED_EXCEL_MIME_TYPES.includes(file.type) && !ALLOWED_EXCEL_EXTENSIONS.includes(ext)) {
    return { ok: false, message: "File harus memiliki format Excel" };
  }

  if (file.size > MAX_EXCEL_FILE_SIZE_BYTES) {
    return { ok: false, message: "File maksimal memiliki ukuran 5 MB" };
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

export function formatImportValidationError(
  rawDetails: unknown,
  fieldLabels?: Record<string, string>,
): string {
  const details = Array.isArray(rawDetails)
    ? rawDetails.filter(
        (d): d is { row?: number; key?: string; field?: string; message: string } =>
          typeof d === "object" &&
          d !== null &&
          "message" in d &&
          typeof (d as { message: unknown }).message === "string",
      )
    : [];

  const duplicates = details.filter(
    (d) =>
      d.message.toLowerCase().includes("terduplikasi") ||
      d.message.toLowerCase().includes("sudah tersimpan") ||
      d.message.toLowerCase().includes("sudah ada di sistem") ||
      d.message.toLowerCase().includes("terdaftar") ||
      d.message.toLowerCase().includes("pernah ditambahkan"),
  );
  const others = details.filter(
    (d) =>
      !d.message.toLowerCase().includes("terduplikasi") &&
      !d.message.toLowerCase().includes("sudah tersimpan") &&
      !d.message.toLowerCase().includes("sudah ada di sistem") &&
      !d.message.toLowerCase().includes("terdaftar") &&
      !d.message.toLowerCase().includes("pernah ditambahkan"),
  );

  const messages: string[] = [];
  if (duplicates.length > 0) {
    const rows = duplicates
      .map((d) => {
        const col = d.field && fieldLabels?.[d.field] ? ` (${fieldLabels[d.field]})` : "";
        return `Baris ${d.row ?? "N/A"}${col}`;
      })
      .join(", ");
    messages.push(`Terdapat ${duplicates.length} data duplikat. Data duplikat di ${rows}.`);
  }
  if (others.length > 0) {
    const otherMsg = others.map((d) => `Baris ${d.row ?? "N/A"}: ${d.message}`).join("\n");
    messages.push(`Terdapat kesalahan format pada baris tertentu:\n${otherMsg}`);
  }

  if (duplicates.length === 0 && others.length === 0) {
    return "File gagal tersimpan. File Import Kosong atau Tidak Valid";
  }

  return `File gagal tersimpan. ${messages.join("\n\n")}`;
}
