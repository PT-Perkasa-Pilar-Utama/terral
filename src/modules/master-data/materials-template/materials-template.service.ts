import { exportToExcel } from "../bulk/bulk.utils";

export async function materialsTemplateService(): Promise<Buffer> {
  const headers = ["Kode", "Nama Barang/Jasa", "Kategori", "Satuan Standar"];
  return await exportToExcel("Template Barang dan Jasa", headers, []);
}
