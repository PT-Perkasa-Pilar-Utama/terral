import type { Cell, Worksheet } from "exceljs";
import type { ColumnLayout } from "./export-layout-columns";
import {
  BODY_BORDER,
  EMPTY_VALUE,
  HEADER_ALIGNMENT,
  HEADER_FILL,
  HEADER_FONT,
  ROW_HEIGHT,
  bodyFont,
  differenceFont,
} from "./export-styles";
import type { ExportCellValue, ExportRow } from "./export-workbook.types";

const TOTAL_PRECISION = 1000;
const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

// Plain integers without a leading zero (delivery and DO numbers) are written
// as numbers, as the template does. Excel flags numeric-looking text with a
// green triangle; codes that would lose a leading zero stay as text.
const PLAIN_INTEGER = /^[1-9]\d*$/;

function toExcelDate(value: string): Date | string {
  const match = ISO_DATE.exec(value);
  if (!match) return value;
  return new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
}

function toCellValue(column: ColumnLayout, value: ExportCellValue): Date | string | number {
  if (value === null) return EMPTY_VALUE;
  if (column.valueType === "date" && typeof value === "string") return toExcelDate(value);
  if (column.valueType === "text" && typeof value === "string" && PLAIN_INTEGER.test(value)) {
    const parsed = Number(value);
    if (Number.isSafeInteger(parsed)) return parsed;
  }
  return value;
}

export function hasNumbers(rows: ExportRow[], key: string): boolean {
  return rows.some((row) => typeof row[key] === "number");
}

export function sumColumn(rows: ExportRow[], key: string): number {
  const total = rows.reduce((acc, row) => {
    const value = row[key];
    return typeof value === "number" ? acc + value : acc;
  }, 0);
  return Math.round(total * TOTAL_PRECISION) / TOTAL_PRECISION;
}

export function styleHeaderCell(cell: Cell, border: Cell["border"]): void {
  cell.font = HEADER_FONT;
  cell.fill = HEADER_FILL;
  cell.border = border;
  cell.alignment = HEADER_ALIGNMENT;
}

export function writeDataRow(
  ws: Worksheet,
  columns: ColumnLayout[],
  row: ExportRow,
  rowNumber: number,
): void {
  columns.forEach((column, index) => {
    const cell = ws.getCell(rowNumber, index + 1);
    const value = row[column.key] ?? null;
    cell.value = toCellValue(column, value);
    if (column.numFmt) cell.numFmt = column.numFmt;

    // A missing number is written as the text "-". Text would left-align, so
    // pin it right to sit where the template's accounting-format dash sits.
    const emptyNumber = value === null && column.valueType === "number";

    // SELISIH keeps the template's blue text; it gets the same border as the
    // rest of the table (the template leaves it borderless).
    const isDifference = column.group === "difference";
    cell.font = isDifference
      ? differenceFont(column.bold === true)
      : bodyFont(column.bold === true);
    cell.border = BODY_BORDER;
    // A column's own alignment (the template's left-aligned DPP) wins over the default right edge.
    const horizontal = column.align ?? (emptyNumber ? "right" : undefined);
    if (isDifference) {
      // The template's SELISIH figures sit on the bottom edge, unwrapped.
      cell.alignment = horizontal ? { horizontal, vertical: "bottom" } : { vertical: "bottom" };
      return;
    }
    cell.alignment = horizontal
      ? { horizontal, vertical: "middle", wrapText: true }
      : { vertical: "middle", wrapText: true };
  });
  ws.getRow(rowNumber).height = ROW_HEIGHT.data;
}
