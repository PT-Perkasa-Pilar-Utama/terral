import { CUSTOMER, DRIVER, LOCATION, MATERIAL, MAX_DATE_DIFF_DAYS } from "./constants";
import type { ReportView } from "./types";

const ALL = { fromDaysAgo: MAX_DATE_DIFF_DAYS, toDaysAgo: 0 } as const;
const EMPTY = { fromDaysAgo: 50, toDaysAgo: 40 } as const;

export const saleMaterialViews: ReportView[] = [
  {
    id: "SM-01",
    report: "sale-material",
    title: "Semua data + export semua halaman satu sheet (AC-R32.06)",
    ...ALL,
    filters: {},
    expectCount: 22,
  },
  {
    id: "SM-02",
    report: "sale-material",
    title: "Satu pelanggan (PBI): NAMA PELANGGAN hilang",
    ...ALL,
    filters: { customer: [CUSTOMER.pbi] },
    expectCount: 16,
  },
  {
    id: "SM-03",
    report: "sale-material",
    title: "PBI + Jenis Kendaraan DTT",
    ...ALL,
    filters: { customer: [CUSTOMER.pbi], category: ["DTT"] },
    expectCount: 16,
  },
  {
    id: "SM-04",
    report: "sale-material",
    title: "SCG + satu material: dua kolom hilang",
    ...ALL,
    filters: { customer: [CUSTOMER.scg], material: [MATERIAL.splitBmi] },
    expectCount: 3,
  },
  {
    id: "SM-05",
    report: "sale-material",
    title: "Dua pelanggan: NAMA PELANGGAN tetap tampil",
    ...ALL,
    filters: { customer: [CUSTOMER.pbi, CUSTOMER.scg] },
    expectCount: 22,
  },
];

export const saleHaulageViews: ReportView[] = [
  {
    id: "SH-01",
    report: "sale-haulage",
    title: "Semua data, Jenis Kuantitas = all",
    ...ALL,
    filters: {},
    quantityType: "all",
    expectCount: 51,
  },
  {
    id: "SH-02",
    report: "sale-haulage",
    title: "S6 selisih positif + negatif, Jenis Kuantitas = all",
    ...ALL,
    filters: {
      customer: [CUSTOMER.vub],
      origin: [LOCATION.bdsPurwakarta],
      destination: [LOCATION.vubKarawang],
      category: ["DTT GENJO"],
    },
    quantityType: "all",
    expectCount: 4,
  },
  {
    id: "SH-03",
    report: "sale-haulage",
    title: "Kombinasi yang sama, Jenis Kuantitas = loading",
    ...ALL,
    filters: {
      customer: [CUSTOMER.vub],
      origin: [LOCATION.bdsPurwakarta],
      destination: [LOCATION.vubKarawang],
      category: ["DTT GENJO"],
    },
    quantityType: "loading",
    expectCount: 4,
  },
  {
    id: "SH-04",
    report: "sale-haulage",
    title: "Kombinasi yang sama, Jenis Kuantitas = unloading",
    ...ALL,
    filters: {
      customer: [CUSTOMER.vub],
      origin: [LOCATION.bdsPurwakarta],
      destination: [LOCATION.vubKarawang],
      category: ["DTT GENJO"],
    },
    quantityType: "unloading",
    expectCount: 4,
  },
  {
    id: "SH-05",
    report: "sale-haulage",
    title: "S1 paging: TAR, BMI, BRIK Sunter, DTT",
    ...ALL,
    filters: {
      customer: [CUSTOMER.tar],
      origin: [LOCATION.bmi],
      destination: [LOCATION.brikSunter],
      category: ["DTT"],
    },
    quantityType: "all",
    expectCount: 25,
  },
  {
    id: "SH-06",
    report: "sale-haulage",
    title: "Hanya TAR: kendaraan internal ikut (ada di sale-haulage)",
    ...ALL,
    filters: { customer: [CUSTOMER.tar] },
    quantityType: "all",
    expectCount: 27,
  },
];

export const travelAllowanceViews: ReportView[] = [
  {
    id: "TA-01",
    report: "travel-allowance",
    title: "Semua data, tanpa filter",
    ...ALL,
    filters: {},
    expectCount: 50,
  },
  {
    id: "TA-02",
    report: "travel-allowance",
    title: "Sopir BABAN saja",
    ...ALL,
    filters: { driver: [DRIVER.baban] },
    expectCount: 18,
  },
  {
    id: "TA-03",
    report: "travel-allowance",
    title: "Sopir DEDEN: nominal 600.000 / 650.000 / 700.000",
    ...ALL,
    filters: { driver: [DRIVER.deden] },
    expectCount: 7,
  },
  {
    id: "TA-04",
    report: "travel-allowance",
    title: "Sopir YATIN: kendaraan internal + SPK trucking_material",
    ...ALL,
    filters: { driver: [DRIVER.yatin] },
    expectCount: 3,
  },
  {
    id: "TA-05",
    report: "travel-allowance",
    title: "Sopir SURYANA + Jenis Kendaraan DTT GEARBOX",
    ...ALL,
    filters: { driver: [DRIVER.suryana], category: ["DTT GEARBOX"] },
    expectCount: 4,
  },
  {
    id: "TA-06",
    report: "travel-allowance",
    title: "Rentang tanpa transaksi",
    ...EMPTY,
    filters: {},
    expectCount: 0,
  },
];
