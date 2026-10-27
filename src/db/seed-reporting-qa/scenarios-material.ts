import { CUSTOMER, DRIVER, LOCATION, MATERIAL } from "./constants";
import { repeat, spec, volume } from "./builders";
import type { SeqSource } from "./builders";
import { VEH } from "./vehicles";
import type { WorkOrderSpec } from "./types";

const FIXED = { orderType: "trucking_material", withDeliveryOrder: true } as const;

// M1: 12 rows for one origin + material -> 2 pages (10 + 2).
function bulkRows(next: SeqSource): WorkOrderSpec[] {
  return repeat(12, (i) =>
    spec(next, {
      ...FIXED,
      scenario: "M1 paging",
      daysAgo: 28 - i,
      vehicle: VEH.yiDtt,
      customerCode: CUSTOMER.pbi,
      materialCode: MATERIAL.pasirAyakBmi,
      originCode: LOCATION.bmi,
      destinationCode: LOCATION.pbiJatiasih,
      driverCode: i % 2 === 0 ? DRIVER.baban : DRIVER.suryana,
      volume: volume(25000 + i * 100, 100),
    }),
  );
}

// M2: other origins / materials / customers so Nama Pemasok (origin), Nama
// Pelanggan and Nama Material each have more than one value in range.
function variedRows(next: SeqSource): WorkOrderSpec[] {
  const tbm = repeat(3, (i) =>
    spec(next, {
      ...FIXED,
      scenario: "M2 TBM",
      daysAgo: 16 - i,
      vehicle: VEH.bbsrDtt,
      customerCode: CUSTOMER.pbi,
      materialCode: MATERIAL.splitTbm,
      originCode: LOCATION.tbm,
      destinationCode: LOCATION.pbiLido,
      driverCode: DRIVER.deden,
      volume: volume(24000 + i * 200, 100),
    }),
  );
  const bdsCariu = repeat(2, (i) =>
    spec(next, {
      ...FIXED,
      scenario: "M2 BDS Cariu",
      daysAgo: 13 - i,
      vehicle: VEH.ttmEngkel,
      customerCode: CUSTOMER.scg,
      materialCode: MATERIAL.splitBdsCariu,
      originCode: LOCATION.bdsCariu,
      destinationCode: LOCATION.scgSentul,
      driverCode: DRIVER.deden,
      volume: volume(8000 + i * 100, 100),
    }),
  );
  const bmiSplit = repeat(3, (i) =>
    spec(next, {
      ...FIXED,
      scenario: "M2 BMI split",
      daysAgo: 10 - i,
      vehicle: VEH.yiGearbox,
      customerCode: CUSTOMER.scg,
      materialCode: MATERIAL.splitBmi,
      originCode: LOCATION.bmi,
      destinationCode: LOCATION.scgSentul,
      driverCode: DRIVER.suryana,
      volume: volume(26000 + i * 100, 100),
    }),
  );
  // Also carries a travel allowance: the travel-allowance report is not
  // limited to trucking_only, so it must pick this row up.
  const yudi = spec(next, {
    ...FIXED,
    scenario: "M2 Yudi + uang jalan",
    daysAgo: 7,
    vehicle: VEH.yiDtt,
    customerCode: CUSTOMER.pbi,
    materialCode: MATERIAL.splitYudiCariu,
    originCode: LOCATION.yudiCariu,
    destinationCode: LOCATION.pbiJatiasih,
    driverCode: DRIVER.yatin,
    travelAllowance: 500000,
    volume: volume(23000, 100),
  });
  return [...tbm, ...bdsCariu, ...bmiSplit, yudi];
}

// M3: an internal vehicle is in scope for material reports; an ongoing SPK is not.
function scopeRows(next: SeqSource): WorkOrderSpec[] {
  const internal = spec(next, {
    ...FIXED,
    scenario: "M3 kendaraan internal",
    daysAgo: 6,
    vehicle: VEH.internalBu,
    customerCode: CUSTOMER.scg,
    materialCode: MATERIAL.splitBdsCariu2,
    originCode: LOCATION.bdsPurwakarta,
    destinationCode: LOCATION.scgSentul,
    driverCode: DRIVER.yatin,
    volume: volume(24500, 100),
  });
  const ongoing = spec(next, {
    ...FIXED,
    scenario: "M3 status ongoing",
    daysAgo: 5,
    status: "ongoing",
    vehicle: VEH.bbsrDtt,
    customerCode: CUSTOMER.pbi,
    materialCode: MATERIAL.splitTbm,
    originCode: LOCATION.tbm,
    destinationCode: LOCATION.pbiLido,
    driverCode: DRIVER.deden,
    volume: null,
  });
  return [internal, ongoing];
}

export function buildMaterialSpecs(next: SeqSource): WorkOrderSpec[] {
  return [...bulkRows(next), ...variedRows(next), ...scopeRows(next)];
}
