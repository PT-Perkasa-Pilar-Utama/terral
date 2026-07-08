import { exportToExcel } from "../bulk/bulk.utils";

export async function categoriesTemplateService(): Promise<Buffer> {
  const headers = ["Tipe Kategori", "Nama Kategori"];
  return await exportToExcel("Template Kategori", headers, []);
}
