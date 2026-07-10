import { exportToExcel } from "../bulk/bulk.utils";

export async function travelAllowanceRatesTemplateService(): Promise<Buffer> {
  const headers = ["Nama Asal", "Nama Tujuan", "Kategori Kendaraan", "Nominal Uang Jalan"];
  return await exportToExcel("Template Uang Jalan", headers, []);
}
