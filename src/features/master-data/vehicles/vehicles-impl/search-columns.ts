import type { SearchColumnOption } from "@/lib/column-search";

export const VEHICLE_SEARCH_COLUMNS: readonly SearchColumnOption[] = [
  { key: "plate_number", label: "Nopol Kendaraan" },
  { key: "volume", label: "Volume (M3)" },
  { key: "category", label: "Kategori Kendaraan" },
  { key: "supplier", label: "Nama Pemasok Kendaraan" },
];
