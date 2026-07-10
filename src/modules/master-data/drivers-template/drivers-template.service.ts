import { exportToExcel } from "../bulk/bulk.utils";

export async function driversTemplateService(): Promise<Buffer> {
  const headers = ["Kode Sopir", "Nama Sopir", "No. KTP", "No. SIM", "No. Telepon"];
  return await exportToExcel("Template Sopir", headers, []);
}
