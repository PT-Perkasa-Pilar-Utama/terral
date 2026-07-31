// Generic category lookup values shared across master-data resources.
// Names mirror the values stored on existing rows so service-layer validation
// of customers.category / materials.category matches by (type, name).
export type CategoryType = "supplier" | "customer" | "material" | "vehicle" | "unit";

export type CategorySeedData = {
  type: CategoryType;
  name: string;
};

export const seedCategories: CategorySeedData[] = [
  { type: "customer", name: "PERUSAHAAN" },
  { type: "customer", name: "PERORANGAN" },
  { type: "supplier", name: "PERUSAHAAN" },
  { type: "supplier", name: "PERORANGAN" },
  { type: "material", name: "MATERIAL BATU" },
  { type: "material", name: "MATERIAL PASIR" },
  { type: "material", name: "MATERIAL CAMPURAN" },
  { type: "material", name: "JASA ANGKUT (TRUCKING ONLY)" },
  { type: "vehicle", name: "DTT GENJO" },
  { type: "vehicle", name: "DTT GEARBOX" },
  { type: "vehicle", name: "DTT BU" },
  { type: "vehicle", name: "DT CDD" },
  { type: "vehicle", name: "DT ENGKEL" },
  { type: "vehicle", name: "DTT" },
  { type: "unit", name: "ton" },
  { type: "unit", name: "m3" },
];
