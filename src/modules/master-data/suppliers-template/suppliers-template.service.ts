import { exportToExcel } from "../bulk/bulk.utils";

export async function suppliersTemplateService(): Promise<Buffer> {
  const headers = ["Nama Pemasok", "Nama Inisial", "Kategori Pemasok"];
  return await exportToExcel("Template Pemasok", headers, []);
}
