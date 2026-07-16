import { exportToExcel, addDropdownValidation } from "../bulk/bulk.utils";
import type ExcelJS from "exceljs";
import { db } from "@/db/client";
import { categories } from "@/db/schema/master";
import { eq, and } from "drizzle-orm";

export async function customersTemplateService(): Promise<Buffer> {
  // Pre-fetch active categories to populate the Excel dropdown validation list dynamically.
  const customerCategories = await db
    .select({ name: categories.name })
    .from(categories)
    .where(and(eq(categories.type, "customer"), eq(categories.isActive, true)));

  const headers = ["Nama Pelanggan", "Kategori", "Inisial"];

  return await exportToExcel("Template Pelanggan", headers, [], (ws: ExcelJS.Worksheet) => {
    // Provide inline instructions via cell notes.
    ws.getCell(1, 1).note = "Wajib diisi. Nama lengkap pelanggan.";
    ws.getCell(1, 2).note = "Wajib diisi. Pilih kategori pelanggan dari dropdown.";
    ws.getCell(1, 3).note = "Wajib diisi. Singkatan atau inisial pelanggan.";

    addDropdownValidation(
      ws,
      customerCategories.map((c) => c.name),
      2, // Kategori is column 2
      "A", // Reference sheet column A
      "Kategori Pelanggan",
      "Pilih kategori pelanggan dari daftar.",
    );
  });
}
