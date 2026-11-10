import ExcelJS from "exceljs";
import type { Worksheet } from "exceljs";

export async function loadFirstSheet(buffer: Buffer): Promise<Worksheet> {
  const wb = new ExcelJS.Workbook();
  // @ts-expect-error bun-types and node buffer declaration compatibility
  await wb.xlsx.load(buffer);
  const ws = wb.worksheets[0];
  if (!ws) throw new Error("No worksheet found");
  return ws;
}

export function rowTexts(ws: Worksheet, rowNumber: number): string[] {
  const values: string[] = [];
  ws.getRow(rowNumber).eachCell({ includeEmpty: false }, (cell) => {
    values.push(cell.text);
  });
  return values;
}
