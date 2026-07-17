import ExcelJS from "exceljs";
import { DomainError } from "@/lib/errors";

export class BadRequestError extends DomainError {
  public constructor(code: string, message: string) {
    super(code, message, 400);
  }
}

export class InvalidImportDataError extends DomainError {
  public constructor(
    conflicts: Array<{ row: number; key: string; field?: string; message: string }>,
  ) {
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
  mutateWs?: (ws: ExcelJS.Worksheet) => void,
): Promise<Buffer> {
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet(sheetName);

  ws.columns = headers.map((h) => ({ header: h, key: h }));

  for (const row of rows) {
    ws.addRow(row);
  }

  // Freeze header row to maintain context when users scroll through large datasets.
  ws.views = [{ state: "frozen", ySplit: 1 }];

  // Apply distinct styling to visually separate the header from the data rows.
  const headerRow = ws.getRow(1);
  headerRow.font = { bold: true };
  headerRow.fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FFF0F0F0" }, // Light gray
  };
  headerRow.alignment = { vertical: "middle", horizontal: "center" };

  // Prevent text clipping for better readability by assigning sensible column widths based on header length.
  headers.forEach((h, index) => {
    ws.getColumn(index + 1).width = Math.max(15, h.length + 5);
  });

  if (mutateWs) {
    mutateWs(ws);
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

export type ImportConflict = {
  row: number;
  key: string;
  field?: string;
  message: string;
};

export function mergeAndSortConflicts(
  validation: ImportConflict[],
  duplicate: ImportConflict[],
): ImportConflict[] {
  return [...validation, ...duplicate].sort((a, b) => a.row - b.row);
}

export const EXCEL_MAX_ROWS = 1000;

export function addDropdownValidation(
  ws: ExcelJS.Worksheet,
  options: string[],
  targetColumn: number,
  refColumnLetter: string,
  promptTitle: string,
  promptMessage: string = "Pilih dari daftar dropdown yang tersedia.",
): void {
  if (options.length === 0) return;
  const refSheet =
    ws.workbook.getWorksheet("_DataReferensi") ??
    ws.workbook.addWorksheet("_DataReferensi", { state: "hidden" });

  options.forEach((opt, index) => {
    refSheet.getCell(`${refColumnLetter}${index + 1}`).value = opt;
  });

  for (let i = 2; i <= EXCEL_MAX_ROWS; i++) {
    ws.getCell(i, targetColumn).dataValidation = {
      type: "list",
      allowBlank: true,
      formulae: [`'_DataReferensi'!$${refColumnLetter}$1:$${refColumnLetter}$${options.length}`],
      showInputMessage: true,
      promptTitle,
      prompt: promptMessage,
    };
  }
}
