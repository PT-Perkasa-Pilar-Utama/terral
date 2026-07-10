import { exportToExcel } from "../bulk/bulk.utils";

export async function locationsTemplateService(): Promise<Buffer> {
  const headers = ["Kode Lokasi", "Nama Lokasi", "Tipe Lokasi"];
  return await exportToExcel("Template Lokasi", headers, []);
}
