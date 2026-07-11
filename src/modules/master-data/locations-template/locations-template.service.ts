import { exportToExcel } from "../bulk/bulk.utils";

export async function locationsTemplateService(): Promise<Buffer> {
  const headers = ["Kode Lokasi", "Nama Lokasi"];
  return await exportToExcel("Template Lokasi", headers, []);
}
