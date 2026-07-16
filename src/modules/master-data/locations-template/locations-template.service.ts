import { exportToExcel } from "../bulk/bulk.utils";
import type ExcelJS from "exceljs";

export async function locationsTemplateService(): Promise<Buffer> {
  const headers = ["Kode Lokasi", "Nama Lokasi"];
  return await exportToExcel("Template Lokasi", headers, [], (ws: ExcelJS.Worksheet) => {
    ws.getCell(1, 1).note = "Wajib diisi. Kode unik untuk lokasi ini.";
    ws.getCell(1, 2).note = "Wajib diisi. Nama lengkap dari lokasi.";
  });
}
