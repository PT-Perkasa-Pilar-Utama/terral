import { exportToExcel } from "../bulk/bulk.utils";

export async function vehiclesTemplateService(): Promise<Buffer> {
  const headers = [
    "Nopol Kendaraan",
    "Tipe Kendaraan",
    "Kategori Kendaraan",
    "Kapasitas (ton)",
    "Panjang (cm)",
    "Lebar (cm)",
    "Tinggi (cm)",
    "Nama Pemasok",
  ];
  return await exportToExcel("Template Kendaraan", headers, []);
}
