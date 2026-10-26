// Column widths in Excel character units, measured on the client's
// "LAPORAN PROGRAM" template. Keys are the export column keys, so each width
// sits next to the column it sizes. Each sheet has its own table because the
// same column is wider or narrower from one report to the next.

export const PURCHASE_HAULAGE_WIDTHS = {
  tanggal: 20.83,
  nama_pemasok: 23.83,
  asal: 16.5,
  tujuan: 18.16,
  no_sj_bds: 24.66,
  nopol: 22.5,
  nama_material: 38.66,
  qty_ton: 14.5,
  qty_m3: 14.5,
  harsat: 13.5,
  dpp: 16.83,
  ppn: 18.16,
  total: 14.83,
} as const;

export const PURCHASE_MATERIAL_WIDTHS = {
  tanggal: 15.66,
  nama_pemasok: 23.83,
  no_do_bds: 16.5,
  no_sj_bds: 18.16,
  nopol: 23.66,
  nama_material: 26.33,
  qty_ton: 22.33,
  qty_m3: 14.5,
  harsat: 14.5,
  dpp: 14.5,
  ppn: 16.83,
  total: 18.16,
} as const;

export const SALE_MATERIAL_WIDTHS = {
  tanggal: 15.66,
  nama_pelanggan: 25,
  no_sj_bds: 16.5,
  nopol: 24.83,
  nama_material: 26.33,
  qty_ton: 18.66,
  qty_m3: 18.66,
  harsat: 26.33,
  dpp: 26.33,
  ppn: 22.33,
  total: 22.16,
} as const;

export const SALE_HAULAGE_WIDTHS = {
  tanggal: 20.83,
  nama_pelanggan: 26.66,
  asal: 16.5,
  tujuan: 18.16,
  no_sj_bds: 24.66,
  nopol: 22.5,
  nama_material: 38.66,
  qty_loading_ton: 14.33,
  qty_loading_m3: 14.33,
  qty_unloading_ton: 14.33,
  qty_unloading_m3: 14.33,
  selisih_ton: 17,
  selisih_m3: 17,
  harsat: 14,
  dpp: 15,
  ppn: 14,
  total: 15,
} as const;

export const TRAVEL_ALLOWANCE_WIDTHS = {
  tanggal: 20.83,
  nama_sopir: 26.5,
  nopol: 16.5,
  jenis_kendaraan: 25.5,
  no_sj_bds: 24.66,
  nama_material: 25.66,
  asal: 26.83,
  tujuan: 28.5,
  uang_jalan: 17.5,
} as const;
