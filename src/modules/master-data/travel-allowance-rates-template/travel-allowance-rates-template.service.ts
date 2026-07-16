import { exportToExcel } from "../bulk/bulk.utils";
import type ExcelJS from "exceljs";
import { db } from "@/db/client";
import { categories } from "@/db/schema/master";
import { eq, and } from "drizzle-orm";

export async function travelAllowanceRatesTemplateService(): Promise<Buffer> {
  // Pre-fetch active categories to populate the Excel dropdown validation list dynamically.
  const vehicleCategories = await db
    .select({ name: categories.name })
    .from(categories)
    .where(and(eq(categories.type, "vehicle"), eq(categories.isActive, true)));

  const headers = ["Nama Asal", "Nama Tujuan", "Kategori Kendaraan", "Nominal Uang Jalan"];

  return await exportToExcel("Template Uang Jalan", headers, [], (ws: ExcelJS.Worksheet) => {
    // Provide inline instructions via cell notes.
    ws.getCell(1, 1).note = "Wajib diisi. Pastikan nama asal sesuai dengan data master lokasi.";
    ws.getCell(1, 2).note = "Wajib diisi. Pastikan nama tujuan sesuai dengan data master lokasi.";
    ws.getCell(1, 3).note = "Wajib diisi. Pilih kategori kendaraan dari dropdown.";
    ws.getCell(1, 4).note = "Wajib diisi. Masukkan angka nominal saja tanpa titik atau koma.";

    // Use a hidden worksheet as the data validation source.
    const refSheet = ws.workbook.addWorksheet("_DataReferensi", { state: "hidden" });
    vehicleCategories.forEach((cat, index) => {
      refSheet.getCell(`A${index + 1}`).value = cat.name;
    });
    const maxCatRow = vehicleCategories.length > 0 ? vehicleCategories.length : 1;

    // Apply validations up to a reasonable limit.
    for (let i = 2; i <= 1000; i++) {
      if (vehicleCategories.length > 0) {
        ws.getCell(i, 3).dataValidation = {
          type: "list",
          allowBlank: true,
          formulae: [`'_DataReferensi'!$A$1:$A$${maxCatRow}`],
          showInputMessage: true,
          promptTitle: "Kategori Kendaraan",
          prompt: "Pilih kategori kendaraan dari daftar.",
        };
      }
    }
  });
}
