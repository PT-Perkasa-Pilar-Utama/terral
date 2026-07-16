import { exportToExcel } from "../bulk/bulk.utils";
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

    // Use a hidden worksheet as the data validation source to safely bypass Excel's 255-character limit for list formulae.
    const refSheet = ws.workbook.addWorksheet("_DataReferensi", { state: "hidden" });
    customerCategories.forEach((cat, index) => {
      refSheet.getCell(`A${index + 1}`).value = cat.name;
    });
    const maxCatRow = customerCategories.length > 0 ? customerCategories.length : 1;

    // Apply validations up to a reasonable limit.
    for (let i = 2; i <= 1000; i++) {
      if (customerCategories.length > 0) {
        ws.getCell(i, 2).dataValidation = {
          type: "list",
          allowBlank: true,
          formulae: [`'_DataReferensi'!$A$1:$A$${maxCatRow}`],
          showInputMessage: true,
          promptTitle: "Kategori Pelanggan",
          prompt: "Pilih kategori pelanggan dari daftar.",
        };
      }
    }
  });
}
