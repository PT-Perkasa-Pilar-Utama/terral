import { exportToExcel } from "../bulk/bulk.utils";

export async function vehiclesTemplateService(): Promise<Buffer> {
  const headers = [
    "Nopol Kendaraan",
    "P (CM)",
    "L (CM)",
    "T (CM)",
    "Volume (M3)",
    "Kategori Kendaraan",
    "Jenis Kendaraan",
    "Nama Pemasok Kendaraan",
  ];
  return await exportToExcel("Template Kendaraan", headers, []);
}
