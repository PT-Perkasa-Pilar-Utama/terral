import { exportToExcel, addDropdownValidation } from "../bulk/bulk.utils";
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
    "Jenis Kendaraan",
    "Kategori Kendaraan",
    "Nama Pemasok Kendaraan",
  ];

  return await exportToExcel("Template Kendaraan", headers, [], (ws: ExcelJS.Worksheet) => {
    // Provide inline instructions via cell notes to guide users without cluttering the template layout.
    ws.getCell(1, 1).note =
      "Wajib diisi. Isi Nopol Kendaraan sesuai contoh.\nContoh: B 1234 XYZ\nPastikan tidak ada duplikasi nopol.";
    ws.getCell(1, 2).note = "Panjang kendaraan dalam CM (Opsional).";
    ws.getCell(1, 3).note = "Lebar kendaraan dalam CM (Opsional).";
    ws.getCell(1, 4).note = "Tinggi kendaraan dalam CM (Opsional).";
    ws.getCell(1, 5).note = "Volume kendaraan dalam M3 (Opsional).\nGunakan titik untuk desimal.";
    ws.getCell(1, 6).note =
      "Wajib diisi. Pilih jenis kendaraan dari opsi dropdown yang disediakan.";
    ws.getCell(1, 7).note = "Wajib diisi. Pilih antara Internal / External.";
    ws.getCell(1, 8).note = "Wajib diisi HANYA JIKA kendaraan External. Dikosongkan jika Internal.";

    addDropdownValidation(
      ws,
      vehicleCategories.map((c) => c.name),
      6,
      "A",
      "Jenis Kendaraan",
      "Pilih jenis kendaraan dari daftar.",
    );

    addDropdownValidation(
      ws,
      ["Internal", "External"],
      7,
      "B",
      "Kategori Kendaraan",
      "Pilih 'Internal' atau 'External' dari daftar.",
    );
  });
}
