import { exportToExcel } from "../bulk/bulk.utils";
import type ExcelJS from "exceljs";
import { db } from "@/db/client";
import { categories } from "@/db/schema/master";
import { eq, and } from "drizzle-orm";

export async function vehiclesTemplateService(): Promise<Buffer> {
  // Pre-fetch active categories to populate the Excel dropdown validation list dynamically.
  const vehicleCategories = await db
    .select({ name: categories.name })
    .from(categories)
    .where(and(eq(categories.type, "vehicle"), eq(categories.isActive, true)));

  const headers = [
    "Nopol Kendaraan",
    "P (CM)",
    "L (CM)",
    "T (CM)",
    "Volume (M3)",
    "Kategori Kendaraan",
    "Jenis Kendaraan",
    "Nama Pemasok Kendaraan",
  ];

  return await exportToExcel("Template Kendaraan", headers, [], (ws: ExcelJS.Worksheet) => {
    // Provide inline instructions via cell notes to guide users without cluttering the template layout.
    ws.getCell(1, 1).note =
      "Wajib diisi. Nopol Kendaraan tanpa spasi.\nContoh: B 1234 XYZ\nPastikan tidak ada duplikasi nopol.";
    ws.getCell(1, 2).note = "Panjang kendaraan dalam CM (Opsional).";
    ws.getCell(1, 3).note = "Lebar kendaraan dalam CM (Opsional).";
    ws.getCell(1, 4).note = "Tinggi kendaraan dalam CM (Opsional).";
    ws.getCell(1, 5).note = "Volume kendaraan dalam M3 (Opsional).\nGunakan titik untuk desimal.";
    ws.getCell(1, 6).note =
      "Wajib diisi. Pilih kategori kendaraan dari opsi dropdown yang disediakan.";
    ws.getCell(1, 7).note = "Wajib diisi. Pilih antara Internal / External.";
    ws.getCell(1, 8).note = "Wajib diisi HANYA JIKA kendaraan External. Dikosongkan jika Internal.";

    // Use a hidden worksheet as the data validation source to safely bypass Excel's 255-character limit for list formulae.
    const refSheet = ws.workbook.addWorksheet("_DataReferensi", { state: "hidden" });
    vehicleCategories.forEach((cat, index) => {
      refSheet.getCell(`A${index + 1}`).value = cat.name;
    });
    const maxCatRow = vehicleCategories.length > 0 ? vehicleCategories.length : 1;

    // Apply validations up to a reasonable limit to balance UX and file size.
    for (let i = 2; i <= 1000; i++) {
      if (vehicleCategories.length > 0) {
        ws.getCell(i, 6).dataValidation = {
          type: "list",
          allowBlank: true,
          formulae: [`'_DataReferensi'!$A$1:$A$${maxCatRow}`],
          showInputMessage: true,
          promptTitle: "Kategori Kendaraan",
          prompt: "Pilih kategori dari daftar.",
        };
      }

      ws.getCell(i, 7).dataValidation = {
        type: "list",
        allowBlank: true,
        formulae: ['"Internal,External"'],
        showInputMessage: true,
        promptTitle: "Jenis Kendaraan",
        prompt: "Pilih 'Internal' atau 'External' dari daftar.",
      };
    }
  });
}
