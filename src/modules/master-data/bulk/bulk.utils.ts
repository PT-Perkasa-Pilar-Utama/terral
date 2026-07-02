import ExcelJS from "exceljs";
import { DomainError } from "@/lib/errors";

export class BadRequestError extends DomainError {
  public constructor(code: string, message: string) {
    super(code, message, 400);
  }
}

export class DuplicateImportDataError extends DomainError {
  public constructor(conflicts: Array<{ row: number; key: string; message: string }>) {
    super(
      "DUPLICATE_IMPORT_DATA",
      "Terdapat data duplikat",
      409,
      conflicts as unknown as ReadonlyArray<{ field: string; message: string }>,
    );
  }
}

export class InvalidImportDataError extends DomainError {
  public constructor(conflicts: Array<{ row: number; key: string; message: string }>) {
    super(
      "INVALID_IMPORT_DATA",
      "Terdapat data yang tidak valid",
      400,
      conflicts as unknown as ReadonlyArray<{ field: string; message: string }>,
    );
  }
}

/**
 * Validates the uploaded file is a valid .xlsx or .xls spreadsheet under 5MB.
 */
export function validateImportFile(file: File): void {
  const name = file.name.toLowerCase();
  if (!name.endsWith(".xlsx") && !name.endsWith(".xls")) {
    throw new BadRequestError("INVALID_FILE_FORMAT", "Format file harus .xlsx atau .xls");
  }

  // 5 MB = 5 * 1024 * 1024 bytes
  const maxBytes = 5 * 1024 * 1024;
  if (file.size > maxBytes) {
    throw new BadRequestError("FILE_TOO_LARGE", "Ukuran file maksimal 5 MB");
  }
}

/**
 * Exports a set of headers and row objects to a Buffer.
 */
export async function exportToExcel(
  sheetName: string,
  headers: string[],
  rows: Record<string, unknown>[],
): Promise<Buffer> {
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet(sheetName);

  ws.columns = headers.map((h) => ({ header: h, key: h }));

  for (const row of rows) {
    ws.addRow(row);
  }

  return Buffer.from((await wb.xlsx.writeBuffer()) as ArrayBuffer);
}

/**
 * Parses an Excel buffer into raw objects, mapping headers to cell values.
 * Returns an array of objects corresponding to rows (excluding the header row).
 */
export async function parseExcel(buffer: Buffer): Promise<Record<string, unknown>[]> {
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(buffer as unknown as ExcelJS.Buffer);

  const ws = wb.worksheets[0];
  if (!ws) {
    return [];
  }

  const result: Record<string, unknown>[] = [];
  let headers: string[] = [];

  ws.eachRow({ includeEmpty: false }, (row, rowNumber) => {
    const values = Array.isArray(row.values) ? row.values.slice(1) : [];
    if (rowNumber === 1) {
      headers = values.map((val) => String(val).trim());
    } else {
      const rowData: Record<string, unknown> = {};
      headers.forEach((header, index) => {
        const val = values[index];
        // Normalize Excel cell object values (like hyperlink/formula) to simple strings if needed
        let finalVal: unknown = val;
        if (val && typeof val === "object") {
          if ("result" in val) {
            finalVal = (val as { result: unknown }).result;
          } else if ("text" in val) {
            finalVal = (val as { text: unknown }).text;
          }
        }
        rowData[header] =
          finalVal !== undefined && finalVal !== null ? String(finalVal).trim() : "";
      });
      result.push({
        _rowNumber: rowNumber,
        ...rowData,
      });
    }
  });

  return result;
}
