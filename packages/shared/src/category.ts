import { z } from "zod";

export const categoryTypeSchema = z.enum(["supplier", "customer", "material", "vehicle", "unit"]);
export type CategoryType = z.infer<typeof categoryTypeSchema>;

export const CATEGORY_TYPES: { value: CategoryType; label: string }[] = [
  { value: "supplier", label: "PEMASOK" },
  { value: "customer", label: "PELANGGAN" },
  { value: "material", label: "BARANG DAN JASA" },
  { value: "vehicle", label: "KENDARAAN" },
  { value: "unit", label: "UNIT JUAL DAN BELI" },
];

export const CATEGORY_TYPE_LABELS: Record<CategoryType, string> = {
  supplier: "PEMASOK",
  customer: "PELANGGAN",
  material: "BARANG DAN JASA",
  vehicle: "KENDARAAN",
  unit: "UNIT JUAL DAN BELI",
};

export const CATEGORY_TYPE_SORT_ORDER: Record<CategoryType, number> = {
  material: 1,
  vehicle: 2,
  customer: 3,
  supplier: 4,
  unit: 5,
};
