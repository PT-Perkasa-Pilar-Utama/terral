import { exportToExcel, addDropdownValidation } from "../bulk/bulk.utils";
import type ExcelJS from "exceljs";
import { db } from "@/db/client";
import { categories } from "@/db/schema/master";
import { eq, and } from "drizzle-orm";

export async function suppliersTemplateService(): Promise<Buffer> {
  // Pre-fetch active categories to populate the Excel dropdown validation list dynamically.
  const supplierCategories = await db
    .select({ name: categories.name })
    .from(categories)
    .where(and(eq(categories.type, "supplier"), eq(categories.isActive, true)));

  const headers = ["Nama Pemasok", "Kategori Pemasok", "Inisial Pemasok"];

  return await exportToExcel("Template Pemasok", headers, [], (ws: ExcelJS.Worksheet) => {
    // Provide inline instructions via cell notes.
    ws.getCell(1, 1).note = "Wajib diisi. Nama lengkap pemasok.";
    ws.getCell(1, 2).note = "Wajib diisi. Pilih kategori pemasok dari dropdown.";
    ws.getCell(1, 3).note = "Wajib diisi. Singkatan atau inisial pemasok.";

    addDropdownValidation(
      ws,
      supplierCategories.map((c) => c.name),
      2, // Kategori is column 2
      "A", // Reference sheet column A
      "Kategori Pemasok",
      "Pilih kategori pemasok dari daftar.",
    );
  });
}
