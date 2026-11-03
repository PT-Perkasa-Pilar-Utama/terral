// Every delivery note / delivery order seeded here starts with this prefix; it
// is the only handle `--clean` uses to find the rows again.
export const SEED_PREFIX = "SEED-RPT-";

export const MAX_DATE_DIFF_DAYS = 61;

export const REPORT_PAGE_SIZE = 10;

// Master codes from seed-data.ts (seedCustomers / seedLocations / seedMaterials / seedDrivers).
export const CUSTOMER = {
  tar: "CUST0013",
  pbi: "CUST0009",
  brik: "CUST0003",
  vub: "CUST0014",
  scg: "CUST0011",
} as const;

export const LOCATION = {
  bmi: "BMI-QR01",
  tbm: "TBM-QR01",
  bdsCariu: "BDS-SP01",
  bdsPurwakarta: "BDS-SP02",
  yudiCariu: "YUD-SP01",
  pbiJatiasih: "PBI-PL03",
  pbiLido: "PBI-PL08",
  brikSunter: "BRIK-PL03",
  scgSentul: "SCG-PL02",
  tbKalimalang: "BAJS-TB02",
  vubKarawang: "VUB-PL02",
} as const;

export const MATERIAL = {
  jasaBdsKarawang: "BDS-001",
  jasaBdsSerpong: "BDS-002",
  jasaBbsrSerpong: "BSR-001",
  pasirAyakBmi: "BMI-005",
  splitBmi: "BMI-008",
  splitTbm: "TBM-003",
  splitBdsCariu: "SPB-001",
  splitBdsCariu2: "SPB-002",
  splitYudiCariu: "SPY-001",
} as const;

export const DRIVER = {
  baban: "9001",
  suryana: "9002",
  deden: "9003",
  yatin: "9006",
} as const;

export const SUPPLIER = {
  ttm: "SUPP0003",
  yi: "SUPP0004",
  bbsr: "SUPP0005",
  mss: "SUPP0002",
} as const;
