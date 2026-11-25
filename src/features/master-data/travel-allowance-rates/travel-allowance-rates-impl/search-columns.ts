import type { SearchColumnOption } from "@/lib/column-search";

export const TRAVEL_ALLOWANCE_RATE_SEARCH_COLUMNS: readonly SearchColumnOption[] = [
  { key: "origin_location", label: "Lokasi Asal" },
  { key: "destination_location", label: "Lokasi Tujuan" },
  { key: "category", label: "Kategori Kendaraan" },
];
