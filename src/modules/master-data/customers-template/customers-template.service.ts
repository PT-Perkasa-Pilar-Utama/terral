import { exportToExcel } from "../bulk/bulk.utils";

export async function customersTemplateService(): Promise<Buffer> {
  const headers = ["Nama Pelanggan", "Inisial", "Kategori"];
  return await exportToExcel("Template Pelanggan", headers, []);
}
