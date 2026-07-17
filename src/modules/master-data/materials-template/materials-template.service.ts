import { exportToExcel, addDropdownValidation } from "../bulk/bulk.utils";
import type ExcelJS from "exceljs";
import { db } from "@/db/client";
import { categories } from "@/db/schema/master";
import { eq, and } from "drizzle-orm";

export async function materialsTemplateService(): Promise<Buffer> {
  // Pre-fetch active categories to populate the Excel dropdown validation list dynamically.
  const materialCategories = await db
    .select({ name: categories.name })
    .from(categories)
    .where(and(eq(categories.type, "material"), eq(categories.isActive, true)));

  const headers = ["Kode", "Nama Barang/Jasa", "Kategori", "Satuan Standar"];

  return await exportToExcel("Template Barang dan Jasa", headers, [], (ws: ExcelJS.Worksheet) => {
    // Provide inline instructions via cell notes.
    ws.getCell(1, 1).note = "Wajib diisi. Kode unik barang/jasa.";
    ws.getCell(1, 2).note = "Wajib diisi. Nama lengkap material atau jasa.";
    ws.getCell(1, 3).note = "Wajib diisi. Pilih kategori material dari dropdown.";
    ws.getCell(1, 4).note = "Wajib diisi. Pilih satuan standar (ton / m3 / RIT).";

    addDropdownValidation(
      ws,
      materialCategories.map((c) => c.name),
      3, // Kategori is column 3
      "A", // Reference sheet column A
      "Kategori Material",
      "Pilih kategori material dari daftar.",
    );

    addDropdownValidation(
      ws,
      ["ton", "m3", "RIT"],
      4, // Satuan is column 4
      "B", // Reference sheet column B
      "Satuan Standar",
      "Pilih satuan standar dari daftar.",
    );
  });
}
