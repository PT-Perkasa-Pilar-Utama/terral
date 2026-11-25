import type { SearchColumnOption } from "@/lib/column-search";

/** Keys are BE-CR-23's `searchColumns` enum; labels are display-only. */
export const WORK_ORDER_SEARCH_COLUMNS: readonly SearchColumnOption[] = [
  { key: "work_order_number", label: "No. SPK" },
  { key: "delivery_note_number", label: "No. SJ" },
  { key: "customer_name", label: "Nama Pelanggan" },
  { key: "plate_number", label: "Nopol" },
  { key: "driver_name", label: "Sopir" },
  { key: "destination_location", label: "Lokasi Tujuan" },
];
