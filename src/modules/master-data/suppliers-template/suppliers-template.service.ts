import { exportToExcel } from "../bulk/bulk.utils";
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

    // Use a hidden worksheet as the data validation source.
    const refSheet = ws.workbook.addWorksheet("_DataReferensi", { state: "hidden" });
    supplierCategories.forEach((cat, index) => {
      refSheet.getCell(`A${index + 1}`).value = cat.name;
    });
    const maxCatRow = supplierCategories.length > 0 ? supplierCategories.length : 1;

    // Apply validations up to a reasonable limit.
    for (let i = 2; i <= 1000; i++) {
      if (supplierCategories.length > 0) {
        ws.getCell(i, 2).dataValidation = {
          type: "list",
          allowBlank: true,
          formulae: [`'_DataReferensi'!$A$1:$A$${maxCatRow}`],
          showInputMessage: true,
          promptTitle: "Kategori Pemasok",
          prompt: "Pilih kategori pemasok dari daftar.",
        };
      }
    }
  });
}
