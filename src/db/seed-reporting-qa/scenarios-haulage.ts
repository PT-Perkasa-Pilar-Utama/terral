import { CUSTOMER, DRIVER, LOCATION, MATERIAL, MAX_DATE_DIFF_DAYS } from "./constants";
import { repeat, spec, volume } from "./builders";
import type { SeqSource } from "./builders";
import { VEH } from "./vehicles";
import type { WorkOrderSpec } from "./types";

const FIXED = { orderType: "trucking_only" } as const;

// S1: 25 rows for one filter combination -> 3 pages (10 + 10 + 5).
function pagingRows(next: SeqSource): WorkOrderSpec[] {
  return repeat(25, (i) =>
    spec(next, {
      ...FIXED,
      scenario: "S1 paging",
      daysAgo: 30 - i,
      vehicle: VEH.yiDtt,
      customerCode: CUSTOMER.tar,
      materialCode: MATERIAL.jasaBdsKarawang,
      originCode: LOCATION.bmi,
      destinationCode: LOCATION.brikSunter,
      driverCode: i % 2 === 0 ? DRIVER.baban : DRIVER.suryana,
      travelAllowance: 800000,
      volume: volume(20000 + i * 500, 200),
    }),
  );
}

// S2: several suppliers / origins / destinations so a column only hides when
// the filter really resolves to a single value.
function autoHideRows(next: SeqSource): WorkOrderSpec[] {
  const bbsr = repeat(3, (i) =>
    spec(next, {
      ...FIXED,
      scenario: "S2 auto-hide BBSR",
      daysAgo: 20 - i,
      vehicle: VEH.bbsrDtt,
      customerCode: CUSTOMER.pbi,
      materialCode: MATERIAL.jasaBbsrSerpong,
      originCode: LOCATION.tbm,
      destinationCode: LOCATION.pbiLido,
      driverCode: DRIVER.deden,
      travelAllowance: 650000,
      volume: volume(18000 + i * 250, 100),
    }),
  );
  const ttm = repeat(2, (i) =>
    spec(next, {
      ...FIXED,
      scenario: "S2 auto-hide TTM",
      daysAgo: 15 - i,
      vehicle: VEH.ttmEngkel,
      customerCode: CUSTOMER.brik,
      materialCode: MATERIAL.jasaBdsSerpong,
      originCode: LOCATION.bmi,
      destinationCode: LOCATION.tbKalimalang,
      driverCode: DRIVER.deden,
      travelAllowance: 600000,
      volume: volume(7000 + i * 100, 50),
    }),
  );
  const mss = repeat(2, (i) =>
    spec(next, {
      ...FIXED,
      scenario: "S2 auto-hide MSS",
      daysAgo: 12 - i,
      vehicle: VEH.mssGenjo,
      customerCode: CUSTOMER.pbi,
      materialCode: MATERIAL.jasaBdsSerpong,
      originCode: LOCATION.bdsCariu,
      destinationCode: LOCATION.pbiLido,
      driverCode: DRIVER.suryana,
      travelAllowance: 650000,
      volume: volume(21000 + i * 100, 150),
    }),
  );
  return [...bbsr, ...ttm, ...mss];
}

// S3: one supplier (YI) with two origins and two vehicle categories sharing a
// destination, so moving Lokasi Asal while keeping Jenis Kendaraan is observable.
function originMoveRows(next: SeqSource): WorkOrderSpec[] {
  const shared = {
    ...FIXED,
    customerCode: CUSTOMER.pbi,
    materialCode: MATERIAL.jasaBdsKarawang,
    destinationCode: LOCATION.pbiJatiasih,
  } as const;
  const dttFromTbm = repeat(3, (i) =>
    spec(next, {
      ...shared,
      scenario: "S3 YI DTT dari TBM",
      daysAgo: 25 - i,
      vehicle: VEH.yiDtt,
      originCode: LOCATION.tbm,
      driverCode: DRIVER.baban,
      travelAllowance: 700000,
      volume: volume(19000 + i * 100, 100),
    }),
  );
  const gearboxFromBmi = repeat(4, (i) =>
    spec(next, {
      ...shared,
      scenario: "S3 YI GEARBOX dari BMI",
      daysAgo: 22 - i,
      vehicle: VEH.yiGearbox,
      originCode: LOCATION.bmi,
      driverCode: DRIVER.suryana,
      travelAllowance: 750000,
      volume: volume(22000 + i * 100, 250),
    }),
  );
  const gearboxFromTbm = repeat(2, (i) =>
    spec(next, {
      ...shared,
      scenario: "S3 YI GEARBOX dari TBM",
      daysAgo: 18 - i,
      vehicle: VEH.yiGearbox,
      originCode: LOCATION.tbm,
      driverCode: DRIVER.baban,
      travelAllowance: 750000,
      volume: volume(22500 + i * 100, 300),
    }),
  );
  return [...dttFromTbm, ...gearboxFromBmi, ...gearboxFromTbm];
}

// S4: SPK that must NOT leak into some reports.
function exclusionRows(next: SeqSource): WorkOrderSpec[] {
  const internal = repeat(2, (i) =>
    spec(next, {
      ...FIXED,
      scenario: "S4 kendaraan internal",
      daysAgo: 10 - i,
      vehicle: VEH.internalBu,
      customerCode: CUSTOMER.tar,
      materialCode: MATERIAL.jasaBdsKarawang,
      originCode: LOCATION.bmi,
      destinationCode: LOCATION.brikSunter,
      driverCode: DRIVER.yatin,
      travelAllowance: 800000,
      volume: volume(24000 + i * 100, 100),
    }),
  );
  const notDone = (status: "ongoing" | "ready_to_process", daysAgo: number): WorkOrderSpec =>
    spec(next, {
      ...FIXED,
      scenario: `S4 status ${status}`,
      daysAgo,
      status,
      vehicle: VEH.yiDtt,
      customerCode: CUSTOMER.tar,
      materialCode: MATERIAL.jasaBdsKarawang,
      originCode: LOCATION.bmi,
      destinationCode: LOCATION.brikSunter,
      driverCode: DRIVER.baban,
      travelAllowance: 800000,
      volume: null,
    });
  const noAllowance = repeat(2, (i) =>
    spec(next, {
      ...FIXED,
      scenario: "S4 tanpa uang jalan",
      daysAgo: 5 - i,
      vehicle: VEH.bbsrDtt,
      customerCode: CUSTOMER.pbi,
      materialCode: MATERIAL.jasaBbsrSerpong,
      originCode: LOCATION.tbm,
      destinationCode: LOCATION.pbiLido,
      driverCode: DRIVER.deden,
      travelAllowance: 0,
      volume: volume(18500 + i * 100, 100),
    }),
  );
  return [...internal, notDone("ongoing", 8), notDone("ready_to_process", 7), ...noAllowance];
}

// S5: rows exactly on the window edges (today and today - 62 days). Both are
// inclusive, and nothing else is seeded on those two days.
function boundaryRows(next: SeqSource): WorkOrderSpec[] {
  return [0, MAX_DATE_DIFF_DAYS].map((daysAgo) =>
    spec(next, {
      ...FIXED,
      scenario: `S5 batas hari ke-${daysAgo}`,
      daysAgo,
      vehicle: VEH.bbsrDtt,
      customerCode: CUSTOMER.scg,
      materialCode: MATERIAL.jasaBbsrSerpong,
      originCode: LOCATION.bmi,
      destinationCode: LOCATION.scgSentul,
      driverCode: DRIVER.deden,
      travelAllowance: 700000,
      volume: volume(20000, 0),
    }),
  );
}

// S6: sale-haulage Jenis Kuantitas, two positive and two negative differences.
function differenceRows(next: SeqSource): WorkOrderSpec[] {
  const cases = [
    { load: 20000, diff: 500 },
    { load: 21000, diff: 1250 },
    { load: 19500, diff: -300 },
    { load: 20500, diff: -750 },
  ];
  return cases.map((c, i) =>
    spec(next, {
      ...FIXED,
      scenario: "S6 selisih",
      daysAgo: 4 - i,
      vehicle: VEH.mssGenjo,
      customerCode: CUSTOMER.vub,
      materialCode: MATERIAL.jasaBdsSerpong,
      originCode: LOCATION.bdsPurwakarta,
      destinationCode: LOCATION.vubKarawang,
      driverCode: DRIVER.suryana,
      travelAllowance: 650000,
      volume: volume(c.load, c.diff),
    }),
  );
}

export function buildHaulageSpecs(next: SeqSource): WorkOrderSpec[] {
  return [
    ...pagingRows(next),
    ...autoHideRows(next),
    ...originMoveRows(next),
    ...exclusionRows(next),
    ...boundaryRows(next),
    ...differenceRows(next),
  ];
}
