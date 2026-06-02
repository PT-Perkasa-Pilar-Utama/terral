const MASTER_DATA_SEED_COUNT = 100;

const CUSTOMER_NAMES = [
  "PT Pembangunan Berkah Indonesia",
  "PT Bangun Djaya Sentosa",
  "PT Karya Beton Nusantara",
  "PT Mitra Tambang Sejahtera",
  "PT Sumber Batu Mandiri",
  "CV Cahaya Logistik Abadi",
  "PT Prima Konstruksi Raya",
  "PT Andesit Jaya Perkasa",
  "PT Sarana Infrastruktur Bogor",
  "CV Maju Lancar Sentosa",
];

const LOCATION_NAMES = [
  "Cianjur",
  "Ciawi",
  "Cibinong",
  "Sentul",
  "Jonggol",
  "Cikampek",
  "Gunung Putri",
  "Klapanunggal",
  "Cileungsi",
  "Parung Panjang",
  "Rumpin",
  "Leuwiliang",
  "Sukabumi",
  "Padalarang",
  "Karawang",
  "Bekasi",
  "Depok",
  "Tangerang",
  "Purwakarta",
  "Subang",
];

const MATERIALS = [
  { name: "Screening Item B", unit: "ton" },
  { name: "Batu Split 1-2", unit: "ton" },
  { name: "Batu Split 2-3", unit: "ton" },
  { name: "Abu Batu", unit: "ton" },
  { name: "Sirtu", unit: "m3" },
  { name: "Pasir Beton", unit: "m3" },
  { name: "Pasir Pasang", unit: "m3" },
  { name: "Makadam", unit: "ton" },
  { name: "Base Course A", unit: "ton" },
  { name: "Limestone", unit: "ton" },
];

const DRIVER_NAMES = [
  "Yusuf Hidayat",
  "Asep Suraep",
  "Dedi Hidayat",
  "Wawan Setiawan",
  "Agus Supriatna",
  "Rahmat Fauzi",
  "Ujang Mulyana",
  "Heri Kurniawan",
  "Jajang Nurjaman",
  "Dadan Ramdani",
  "Bambang Suryana",
  "Taufik Ismail",
  "Slamet Riyadi",
  "Rudi Hartono",
  "Iwan Saputra",
  "Nana Suprana",
  "Cecep Permana",
  "Andri Maulana",
  "Rizki Pratama",
  "Fajar Nugraha",
];

const ADDRESS_AREAS = [
  "Bogor",
  "Cianjur",
  "Sukabumi",
  "Bekasi",
  "Karawang",
  "Depok",
  "Tangerang",
  "Purwakarta",
  "Subang",
  "Bandung Barat",
];

function range(count: number): number[] {
  return Array.from({ length: count }, (_, index) => index + 1);
}

function pad2(value: number): string {
  return String(value).padStart(2, "0");
}

function pad3(value: number): string {
  return String(value).padStart(3, "0");
}

function itemAt<T>(items: T[], index: number): T {
  const item = items[(index - 1) % items.length];
  if (item === undefined) {
    throw new Error("Seed data source is empty.");
  }
  return item;
}

function locationType(index: number): string {
  if (index % 3 === 0) {
    return "bidirectional";
  }
  if (index % 2 === 0) {
    return "destination";
  }
  return "origin";
}

function customerName(index: number): string {
  const baseName = itemAt(CUSTOMER_NAMES, index);
  const branchNumber = Math.ceil(index / CUSTOMER_NAMES.length);
  return `${baseName} Cabang ${pad2(branchNumber)}`;
}

function locationName(index: number): string {
  const baseName = itemAt(LOCATION_NAMES, index);
  const sectorNumber = Math.ceil(index / LOCATION_NAMES.length);
  return `${baseName} Area ${pad2(sectorNumber)}`;
}

function driverName(index: number): string {
  const baseName = itemAt(DRIVER_NAMES, index);
  const batchNumber = Math.ceil(index / DRIVER_NAMES.length);
  return `${baseName} ${pad2(batchNumber)}`;
}

function platePrefix(index: number): string {
  if (index % 5 === 0) {
    return "D";
  }
  if (index % 3 === 0) {
    return "F";
  }
  return "B";
}

const masterDataIndexes = range(MASTER_DATA_SEED_COUNT);

export const seedLocationCodes = masterDataIndexes.map((index) => `LOC${pad3(index)}`);

const VEHICLE_CATEGORIES = ["DTT GENJO", "DTT GEARBOX", "DTT BU", "DT CDD", "DT ENGKEL"];

export const seedCustomers = masterDataIndexes.map((index) => ({
  code: `CUST${pad3(index)}`,
  name: customerName(index),
  category: index % 2 === 0 ? "PERUSAHAAN" : "PERORANGAN",
  address: `Jl. Raya ${itemAt(ADDRESS_AREAS, index)} KM ${4 + index}, ${itemAt(ADDRESS_AREAS, index)}`,
  contact: `PIC ${pad3(index)} 0812-91${pad2(index)}-${String(1000 + index).padStart(4, "0")}`,
}));

const MATERIAL_CATEGORIES = ["MATERIAL BATU", "MATERIAL PASIR", "MATERIAL CAMPURAN", "JASA ANGKUT"];

export const seedMaterials = masterDataIndexes.map((index) => {
  const material = itemAt(MATERIALS, index);
  return {
    code: `MAT${pad3(index)}`,
    name: `${material.name} ${pad2(Math.ceil(index / MATERIALS.length))}`,
    category: itemAt(MATERIAL_CATEGORIES, index),
    defaultUnit: material.unit,
  };
});

export const seedLocations = masterDataIndexes.map((index) => ({
  code: `LOC${pad3(index)}`,
  name: locationName(index),
  type: locationType(index),
}));

export const seedVehicles = masterDataIndexes.map((index) => ({
  plateNumber: `${platePrefix(index)} ${String(8000 + index).padStart(4, "0")} ${index % 2 === 0 ? "BDS" : "TRL"}`,
  vehicleType: index % 2 === 0 ? ("external" as const) : ("internal" as const),
  vehicleCategory: itemAt(VEHICLE_CATEGORIES, index),
  capacity: `${8 + (index % 8)} ton`,
}));

export const seedDrivers = masterDataIndexes.map((index) => ({
  code: String(9000 + index),
  name: driverName(index),
  idCardNumber: `320101${String(10_000_000_000 + index).padStart(10, "0")}`,
  driverLicenseNumber: `B-${String(1_000_000_000 + index).padStart(10, "0")}`,
  phone: `0812-92${pad2(index)}-${String(2000 + index).padStart(4, "0")}`,
}));

export const seedTravelAllowanceRates = masterDataIndexes.map((index) => ({
  originCode: `LOC${pad3(index)}`,
  destinationCode: `LOC${pad3((index % MASTER_DATA_SEED_COUNT) + 1)}`,
  vehicleCategory: itemAt(VEHICLE_CATEGORIES, index),
  amount: `${300_000 + index * 5_000}.00`,
}));
