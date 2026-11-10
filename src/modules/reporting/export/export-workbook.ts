import ExcelJS from "exceljs";
import type { Worksheet } from "exceljs";
import { QUANTITY_GROUP_LABELS } from "./export-layout-columns";
import type { ColumnLayout } from "./export-layout-columns";
import {
  COMPANY_FONT,
  COMPANY_NAME,
  EMPTY_VALUE,
  FILTER_FONT,
  FILTER_SEPARATOR,
  FILTER_SEPARATOR_FONT,
  GROUP_HEADER_BORDER,
  HEADER_BORDER,
  HEADER_FILL,
  HEADER_FONT,
  ROW_HEIGHT,
  SHEET_ZOOM_SCALE,
  TITLE_FONT,
  TOTAL_BORDER,
  TOTAL_LABEL,
} from "./export-styles";
import { hasNumbers, styleHeaderCell, sumColumn, writeDataRow } from "./export-workbook-cells";
import type { ReportWorkbookInput } from "./export-workbook.types";

// Filter label sits in column A, the ":" in column C and the value in column D.
const FILTER_LABEL_COLUMN = 1;
const FILTER_SEPARATOR_COLUMN = 3;
const FILTER_VALUE_COLUMN = 4;
// Two empty rows separate the filter block from the table header, and one
// empty row separates the last data row from the TOTAL row.
const ROWS_BETWEEN_FILTERS_AND_HEADER = 3;
const ROWS_BETWEEN_DATA_AND_TOTAL = 2;

function writeHeaderBlock(ws: Worksheet, input: ReportWorkbookInput, lastLetter: string): void {
  const { layout, filterLines } = input;

  const companyCell = ws.getCell(layout.companyRow, 1);
  companyCell.value = COMPANY_NAME;
  companyCell.font = COMPANY_FONT;
  companyCell.alignment = { vertical: layout.companyVertical };
  ws.getRow(layout.companyRow).height = layout.companyRowHeight;

  ws.mergeCells(`A${layout.titleRow}:${lastLetter}${layout.titleRow}`);
  const titleCell = ws.getCell(layout.titleRow, 1);
  titleCell.value = layout.title;
  titleCell.font = TITLE_FONT;
  titleCell.alignment = { horizontal: "center", vertical: layout.titleVertical };
  ws.getRow(layout.titleRow).height = layout.titleRowHeight;

  filterLines.forEach((line, index) => {
    const rowNumber = layout.firstFilterRow + index;
    const label = ws.getCell(rowNumber, FILTER_LABEL_COLUMN);
    label.value = line.label;
    label.font = FILTER_FONT;
    label.alignment = { horizontal: "left" };

    const separator = ws.getCell(rowNumber, FILTER_SEPARATOR_COLUMN);
    separator.value = FILTER_SEPARATOR;
    separator.font = FILTER_SEPARATOR_FONT;
    separator.alignment = { horizontal: "center" };

    const value = ws.getCell(rowNumber, FILTER_VALUE_COLUMN);
    value.value = line.value;
    value.font = FILTER_FONT;
    value.alignment = { horizontal: "left" };

    ws.getRow(rowNumber).height = ROW_HEIGHT.filter;
  });
}

function writeGroupRow(ws: Worksheet, columns: ColumnLayout[], rowNumber: number): void {
  let index = 0;
  while (index < columns.length) {
    const group = columns[index]?.group;
    if (!group) {
      index += 1;
      continue;
    }
    let end = index;
    while (columns[end + 1]?.group === group) end += 1;

    const startColumn = index + 1;
    const endColumn = end + 1;
    // Style every cell of the range before merging so the outer border
    // (top, left, right, bottom) is drawn across the whole merged block.
    for (let column = startColumn; column <= endColumn; column += 1) {
      styleHeaderCell(ws.getCell(rowNumber, column), GROUP_HEADER_BORDER);
    }
    if (endColumn > startColumn) ws.mergeCells(rowNumber, startColumn, rowNumber, endColumn);
    ws.getCell(rowNumber, startColumn).value = QUANTITY_GROUP_LABELS[group];
    index = end + 1;
  }
  ws.getRow(rowNumber).height = ROW_HEIGHT.groupHeader;
}

function writeTotalRow(
  ws: Worksheet,
  input: ReportWorkbookInput,
  columns: ColumnLayout[],
  firstDataRow: number,
  totalRowNumber: number,
): void {
  const lastDataRow = firstDataRow + input.rows.length - 1;
  const hasRows = input.rows.length > 0;

  columns.forEach((column, index) => {
    const cell = ws.getCell(totalRowNumber, index + 1);
    cell.font = HEADER_FONT;
    cell.fill = HEADER_FILL;
    cell.border = TOTAL_BORDER;
    cell.alignment = { horizontal: input.layout.totalAlign, vertical: "middle" };

    if (index === 0) {
      cell.value = TOTAL_LABEL;
      cell.alignment = { horizontal: "left", vertical: "middle" };
      return;
    }
    if (!column.sumInTotal) return;

    // Price columns have no source yet: a total over only "-" is shown as "-",
    // not as a 0 that would read as a real figure.
    if (hasRows && !hasNumbers(input.rows, column.key)) {
      cell.value = EMPTY_VALUE;
      return;
    }
    const result = sumColumn(input.rows, column.key);
    const letter = ws.getColumn(index + 1).letter;
    cell.value = hasRows
      ? { formula: `SUM(${letter}${firstDataRow}:${letter}${lastDataRow})`, result }
      : result;
    if (column.totalNumFmt) cell.numFmt = column.totalNumFmt;
  });
  ws.getRow(totalRowNumber).height = ROW_HEIGHT.total;
}

function computeRenderedLength(value: unknown, column: ColumnLayout): number {
  if (value === null || value === undefined) return 1;
  if (column.valueType === "date") return 9;
  if (typeof value === "number") {
    return Math.round(value).toLocaleString("en-US").length;
  }
  return String(value).length;
}

function computeColumnWidth(column: ColumnLayout, rows: ReportWorkbookInput["rows"]): number {
  let maxLength = column.label.length;
  for (const row of rows) {
    const len = computeRenderedLength(row[column.key], column);
    if (len > maxLength) {
      maxLength = len;
    }
  }
  return Math.max(column.width, maxLength + 3);
}

/**
 * Renders one report into a single-sheet workbook laid out like the client's
 * "LAPORAN PROGRAM" template: company + title rows, filter block, table
 * header (with QTY group row for sale-haulage), data rows, blank row, TOTAL.
 */
export async function renderReportWorkbook(input: ReportWorkbookInput): Promise<Buffer> {
  const { layout, visibleColumns, filterLines, rows } = input;
  const columns = layout.columns.filter((column) => visibleColumns.includes(column.key));

  const wb = new ExcelJS.Workbook();
  // ExcelJS drops a cached formula result of 0; recalculating on open keeps
  // every TOTAL cell correct regardless of the cached value.
  wb.calcProperties.fullCalcOnLoad = true;
  const ws = wb.addWorksheet(layout.sheetName, {
    views: [{ zoomScale: SHEET_ZOOM_SCALE, zoomScaleNormal: SHEET_ZOOM_SCALE }],
  });
  columns.forEach((column, index) => {
    ws.getColumn(index + 1).width = computeColumnWidth(column, rows);
  });
  // The title is merged across the layout's title span (the template's sale-haulage
  // sheet merges A:N even though its table runs to R), capped at the visible columns.
  const titleColumns = Math.max(
    Math.min(layout.titleLastColumn ?? columns.length, columns.length),
    1,
  );
  const lastLetter = ws.getColumn(titleColumns).letter;

  writeHeaderBlock(ws, input, lastLetter);

  const lastFilterRow = layout.firstFilterRow + filterLines.length - 1;
  const headerRowNumber = lastFilterRow + ROWS_BETWEEN_FILTERS_AND_HEADER;
  if (columns.some((column) => column.group !== undefined)) {
    writeGroupRow(ws, columns, headerRowNumber - 1);
  }

  columns.forEach((column, index) => {
    const cell = ws.getCell(headerRowNumber, index + 1);
    cell.value = column.label;
    styleHeaderCell(cell, HEADER_BORDER);
  });
  ws.getRow(headerRowNumber).height = ROW_HEIGHT.header;

  const firstDataRow = headerRowNumber + 1;
  rows.forEach((row, index) => writeDataRow(ws, columns, row, firstDataRow + index));

  const lastContentRow = rows.length > 0 ? firstDataRow + rows.length - 1 : headerRowNumber;
  writeTotalRow(ws, input, columns, firstDataRow, lastContentRow + ROWS_BETWEEN_DATA_AND_TOTAL);

  return Buffer.from(await wb.xlsx.writeBuffer());
}
