import { exportToExcel } from "../bulk/bulk.utils";
import type ExcelJS from "exceljs";

export async function driversTemplateService(): Promise<Buffer> {
  const headers = ["Kode ID Sopir", "Nama Sopir"];
  return await exportToExcel("Template Sopir", headers, [], (ws: ExcelJS.Worksheet) => {
    ws.getCell(1, 1).note = "Wajib diisi. Kode unik ID Sopir.";
    ws.getCell(1, 2).note = "Wajib diisi. Nama lengkap sopir.";
  });
}
