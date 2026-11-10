import { REPORT_PAGE_SIZE } from "./constants";
import { differenceM3, differenceTon } from "./builders";
import type { FilterKey, ReportKey, ReportView, Totals, ViewFilters, WorkOrderSpec } from "./types";

type Gate = {
  key: FilterKey;
  children: Gate[];
};

function gate(key: FilterKey, ...children: Gate[]): Gate {
  return { key, children };
}

// Mirrors the cascade gating in src/modules/reporting/reporting-repository-impl/*.queries.ts:
// a child filter only applies when its parent holds a value. Keep in sync if BE changes.
const GATES: Record<ReportKey, Gate[]> = {
  "purchase-haulage": [gate("supplier", gate("origin", gate("destination", gate("category"))))],
  "purchase-material": [gate("origin", gate("material"))],
  "sale-material": [gate("customer", gate("category"), gate("material"))],
  "sale-haulage": [gate("customer", gate("origin", gate("destination", gate("category"))))],
  "travel-allowance": [gate("driver", gate("origin", gate("destination")), gate("category"))],
};

function readValue(s: WorkOrderSpec, key: FilterKey): string | null {
  switch (key) {
    case "supplier":
      return s.vehicle.supplierCode;
    case "customer":
      return s.customerCode;
    case "driver":
      return s.driverCode;
    case "origin":
      return s.originCode;
    case "destination":
      return s.destinationCode;
    case "category":
      return s.vehicle.category;
    case "material":
      return s.materialCode;
  }
}

function passesGates(s: WorkOrderSpec, gates: Gate[], filters: ViewFilters): boolean {
  for (const g of gates) {
    const wanted = filters[g.key] ?? [];
    if (wanted.length === 0) {
      continue;
    }
    const actual = readValue(s, g.key);
    if (actual === null || !wanted.includes(actual)) {
      return false;
    }
    if (!passesGates(s, g.children, filters)) {
      return false;
    }
  }
  return true;
}

function inReportScope(s: WorkOrderSpec, report: ReportKey): boolean {
  switch (report) {
    case "purchase-haulage":
      return s.vehicle.type === "external";
    case "purchase-material":
    case "sale-material":
      return s.orderType === "trucking_material";
    case "sale-haulage":
      return s.orderType === "trucking_only";
    case "travel-allowance":
      return s.travelAllowance > 0;
  }
}

export function matchingRows(specs: WorkOrderSpec[], view: ReportView): WorkOrderSpec[] {
  return specs
    .filter(
      (s) =>
        s.status === "done" &&
        s.daysAgo <= view.fromDaysAgo &&
        s.daysAgo >= view.toDaysAgo &&
        inReportScope(s, view.report) &&
        passesGates(s, GATES[view.report], view.filters),
    )
    .sort((a, b) => b.daysAgo - a.daysAgo || a.seq - b.seq);
}

export function computeTotals(rows: WorkOrderSpec[]): Totals {
  const totals: Totals = {
    loadingTon: 0,
    loadingM3: 0,
    unloadingTon: 0,
    unloadingM3: 0,
    diffTon: 0,
    diffM3: 0,
    travelAllowance: 0,
  };
  for (const row of rows) {
    totals.travelAllowance += row.travelAllowance;
    if (row.volume) {
      totals.loadingTon += row.volume.loadingTon;
      totals.loadingM3 += row.volume.loadingM3;
      totals.unloadingTon += row.volume.unloadingTon;
      totals.unloadingM3 += row.volume.unloadingM3;
      totals.diffTon += differenceTon(row.volume);
      totals.diffM3 += differenceM3(row.volume);
    }
  }
  return totals;
}

export function pageSizes(count: number): number[] {
  const sizes: number[] = [];
  for (let left = count; left > 0; left -= REPORT_PAGE_SIZE) {
    sizes.push(Math.min(left, REPORT_PAGE_SIZE));
  }
  return sizes;
}

// Column that disappears when its filter holds exactly one value (spec 13 / MRTM).
const HIDEABLE: Record<ReportKey, Partial<Record<FilterKey, string>>> = {
  "purchase-haulage": { supplier: "NAMA PEMASOK", origin: "ASAL", destination: "TUJUAN" },
  "purchase-material": { origin: "NAMA PEMASOK", material: "NAMA MATERIAL" },
  "sale-material": { customer: "NAMA PELANGGAN", material: "NAMA MATERIAL" },
  "sale-haulage": { customer: "NAMA PELANGGAN", origin: "ASAL", destination: "TUJUAN" },
  "travel-allowance": {
    driver: "NAMA SOPIR",
    category: "JENIS KENDARAAN",
    origin: "ASAL",
    destination: "TUJUAN",
  },
};

const FILTER_KEYS: FilterKey[] = [
  "supplier",
  "customer",
  "driver",
  "origin",
  "destination",
  "category",
  "material",
];

export function hiddenColumns(view: ReportView): string[] {
  const labels = HIDEABLE[view.report];
  const hidden: string[] = [];
  for (const key of FILTER_KEYS) {
    const label = labels[key];
    if (label && (view.filters[key] ?? []).length === 1) {
      hidden.push(label);
    }
  }
  return hidden;
}
