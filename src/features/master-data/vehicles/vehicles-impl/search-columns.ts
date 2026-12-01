import type { SearchColumnOption } from "@/lib/column-search";

/** Keys are the backend `searchColumns` whitelist; labels match the table headers and cells. */
export const VEHICLE_SEARCH_COLUMNS: readonly SearchColumnOption[] = [
  { key: "plate_number", label: "Nopol Kendaraan" },
  { key: "length", label: "P (CM)" },
  { key: "width", label: "L (CM)" },
  { key: "height", label: "T (CM)" },
  { key: "volume", label: "Volume (M3)" },
  { key: "category", label: "Jenis Kendaraan" },
  { key: "vehicle_type", label: "Kategori Kendaraan" },
  { key: "supplier", label: "Nama Pemasok Kendaraan" },
];
