import type { VehicleSeedData } from "./seed-data-modules/vehicles";
import { seedVehicles } from "./seed-data-modules/vehicles";
import { seedCustomers } from "./seed-data-modules/customers";
import { seedMaterials } from "./seed-data-modules/materials";
import { seedDrivers } from "./seed-data-modules/drivers";
import { seedLocations } from "./seed-data-modules/locations";
import type { CategorySeedData } from "./seed-data-modules/categories";
import { seedCategories } from "./seed-data-modules/categories";

export { seedVehicles, type VehicleSeedData };
export { seedCustomers };
export { seedMaterials };
export { seedDrivers };
export { seedLocations };
export { seedCategories, type CategorySeedData };

export const seedSuppliers = [
  {
    code: "SUPP0001",
    name: "BUKIT MUTIARA INDONESIA, PT",
    inisial: "BMI",
    category: "PERUSAHAAN",
  },
  {
    code: "SUPP0002",
    name: "MANDIRI SEJAHTERA SENTRA, PT",
    inisial: "MSS",
    category: "PERUSAHAAN",
  },
  {
    code: "SUPP0003",
    name: "TARABATUH MANUNGGAL, PT",
    inisial: "TTM",
    category: "PERUSAHAAN",
  },
  {
    code: "SUPP0004",
    name: "YUDI ISKANDAR, BPK",
    inisial: "YI",
    category: "PERORANGAN",
  },
  {
    code: "SUPP0005",
    name: "BESI BAJA SUMBER REZEKI, PT",
    inisial: "BBSR",
    category: "PERUSAHAAN",
  },
];

export const seedLocationCodes = seedLocations.map((location) => location.code);

// Keep the master-data seeds consistent with the categories seed: every
// `category` used by a seeded customer/supplier/material must exist in
// seedCategories (the source for the pickers and category validation).
// Runs at import so any seed script (dev/qa/prod) fails fast on drift.
const seededCategoryKeys = new Set(seedCategories.map((c) => `${c.type}:${c.name}`));

function assertCategoryReference(
  type: CategorySeedData["type"],
  name: string,
  label: string,
): void {
  if (!seededCategoryKeys.has(`${type}:${name}`)) {
    throw new Error(
      `Seed ${label} references ${type} category "${name}" that is not in seedCategories.`,
    );
  }
}

for (const customer of seedCustomers) {
  assertCategoryReference("customer", customer.category, `customer ${customer.code}`);
}
for (const supplier of seedSuppliers) {
  assertCategoryReference("supplier", supplier.category, `supplier ${supplier.code}`);
}
for (const material of seedMaterials) {
  assertCategoryReference("material", material.category, `material ${material.code}`);
}

// "DT TRONTON GEARBOX" -> "DTT GEARBOX", "DT TRONTON GENJO" -> "DTT GENJO",
// "DT TRONTON BU" -> "DTT BU", "DT TRONTON" -> "DTT" (external),
// "DT ENGKEL" -> "DT ENGKEL", "DT CDD" -> "DT CDD"
export const seedTravelAllowanceRates = [
  {
    originCode: "BMI-QR01",
    destinationCode: "PBI-PL03",
    vehicleCategory: "DTT GEARBOX",
    amount: "750000.00",
  },
  {
    originCode: "BMI-QR01",
    destinationCode: "PBI-PL08",
    vehicleCategory: "DTT GENJO",
    amount: "650000.00",
  },
  {
    originCode: "BMI-QR01",
    destinationCode: "BRIK-PL03",
    vehicleCategory: "DTT BU",
    amount: "800000.00",
  },
  {
    originCode: "BMI-QR01",
    destinationCode: "BRIK-PL03",
    vehicleCategory: "DTT",
    amount: "800000.00",
  },
  {
    originCode: "BMI-QR01",
    destinationCode: "SCG-PL02",
    vehicleCategory: "DTT",
    amount: "700000.00",
  },
  {
    originCode: "BMI-QR01",
    destinationCode: "BAJS-TB02",
    vehicleCategory: "DT ENGKEL",
    amount: "600000.00",
  },
  {
    originCode: "BMI-QR01",
    destinationCode: "BAJS-TB01",
    vehicleCategory: "DT CDD",
    amount: "600000.00",
  },
];
