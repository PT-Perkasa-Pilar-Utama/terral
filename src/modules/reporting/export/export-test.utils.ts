import ExcelJS from "exceljs";

export async function parseSheetContent(buffer: Buffer): Promise<{
  sheetName: string;
  rows: string[][];
}> {
  const wb = new ExcelJS.Workbook();
  // @ts-expect-error bun-types and node buffer declaration compatibility
  await wb.xlsx.load(buffer);
  const ws = wb.worksheets[0];
  if (!ws) throw new Error("No worksheet found");

  const rows: string[][] = [];
  ws.eachRow({ includeEmpty: false }, (row) => {
    const rowValues: string[] = [];
    row.eachCell({ includeEmpty: true }, (cell) => {
      rowValues.push(cell.value !== null && cell.value !== undefined ? String(cell.value) : "");
    });
    rows.push(rowValues);
  });

  return { sheetName: ws.name, rows };
}
