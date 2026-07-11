import { exportToExcel } from "../bulk/bulk.utils";

export async function suppliersTemplateService(): Promise<Buffer> {
  const headers = ["Nama Pemasok", "Kategori Pemasok", "Inisial Pemasok"];
  return await exportToExcel("Template Pemasok", headers, []);
}
