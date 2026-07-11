import { exportToExcel } from "../bulk/bulk.utils";

export async function driversTemplateService(): Promise<Buffer> {
  const headers = ["Kode ID Sopir", "Nama Sopir"];
  return await exportToExcel("Template Sopir", headers, []);
}
