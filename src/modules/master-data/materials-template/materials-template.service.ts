import { exportToExcel } from "../bulk/bulk.utils";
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

    // Use a hidden worksheet as the data validation source.
    const refSheet = ws.workbook.addWorksheet("_DataReferensi", { state: "hidden" });
    materialCategories.forEach((cat, index) => {
      refSheet.getCell(`A${index + 1}`).value = cat.name;
    });
    const maxCatRow = materialCategories.length > 0 ? materialCategories.length : 1;

    // Apply validations up to a reasonable limit.
    for (let i = 2; i <= 1000; i++) {
      if (materialCategories.length > 0) {
        ws.getCell(i, 3).dataValidation = {
          type: "list",
          allowBlank: true,
          formulae: [`'_DataReferensi'!$A$1:$A$${maxCatRow}`],
          showInputMessage: true,
          promptTitle: "Kategori Material",
          prompt: "Pilih kategori material dari daftar.",
        };
      }

      ws.getCell(i, 4).dataValidation = {
        type: "list",
        allowBlank: true,
        formulae: ['"ton,m3,RIT"'],
        showInputMessage: true,
        promptTitle: "Satuan Standar",
        prompt: "Pilih satuan standar dari daftar.",
      };
    }
  });
}
