import type { Category } from "@/modules/master-data/master-data.schema";

export type CategoryTypeEnum = Category["type"];

export const CATEGORY_TYPES: { value: CategoryTypeEnum; label: string }[] = [
  { value: "supplier", label: "PEMASOK" },
  { value: "customer", label: "PELANGGAN" },
  { value: "material", label: "BARANG DAN JASA" },
  { value: "vehicle", label: "KENDARAAN" },
  { value: "unit", label: "UNIT JUAL DAN BELI" },
];

export const CATEGORY_TYPE_LABELS: Record<CategoryTypeEnum, string> = {
  supplier: "PEMASOK",
  customer: "PELANGGAN",
  material: "BARANG DAN JASA",
  vehicle: "KENDARAAN",
  unit: "UNIT JUAL DAN BELI",
};
