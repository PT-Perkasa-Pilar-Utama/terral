import { exportToExcel, addDropdownValidation } from "../bulk/bulk.utils";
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

    addDropdownValidation(
      ws,
      vehicleCategories.map((c) => c.name),
      3, // Kategori Kendaraan is column 3
      "A", // Reference sheet column A
      "Kategori Kendaraan",
      "Pilih kategori kendaraan dari daftar.",
    );
  });
}
