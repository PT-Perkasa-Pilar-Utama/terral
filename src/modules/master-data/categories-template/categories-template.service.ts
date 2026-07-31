import { exportToExcel } from "../bulk/bulk.utils";
import type ExcelJS from "exceljs";

export async function categoriesTemplateService(): Promise<Buffer> {
  const headers = ["Jenis Kategori", "Nama Kategori"];
  return await exportToExcel("Template Kategori", headers, [], (ws: ExcelJS.Worksheet) => {
    ws.getCell(1, 1).note = "Wajib diisi. Pilih jenis kategori dari dropdown.";
    ws.getCell(1, 2).note = "Wajib diisi. Nama spesifik kategori.";

    // Apply validations up to a reasonable limit.
    for (let i = 2; i <= 1000; i++) {
      ws.getCell(i, 1).dataValidation = {
        type: "list",
        allowBlank: true,
        formulae: ['"PEMASOK,PELANGGAN,BARANG DAN JASA,KENDARAAN,UNIT JUAL DAN BELI"'],
        showInputMessage: true,
        promptTitle: "Jenis Kategori",
        prompt: "Pilih jenis kategori dari daftar.",
      };
    }
  });
}
