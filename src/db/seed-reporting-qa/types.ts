export type ReportKey =
  | "purchase-haulage"
  | "purchase-material"
  | "sale-material"
  | "sale-haulage"
  | "travel-allowance";

export type QuantityType = "loading" | "unloading" | "all";

export type VehicleRef = {
  plate: string;
  type: "internal" | "external";
  // Vehicle category name as stored in `categories` (type = "vehicle").
  category: string;
  supplierCode: string | null;
  // False for vehicles that already come from seed-dev (never created/deleted here).
  createdByScript: boolean;
};

// Volumes are kept as integer thousandths so totals never pick up float noise.
export type VolumeMilli = {
  loadingTon: number;
  unloadingTon: number;
  loadingM3: number;
  unloadingM3: number;
};

export type WorkOrderSpec = {
  seq: number;
  scenario: string;
  daysAgo: number;
  orderType: "trucking_material" | "trucking_only";
  status: "ongoing" | "ready_to_process" | "done";
  vehicle: VehicleRef;
  customerCode: string;
  materialCode: string | null;
  originCode: string;
  destinationCode: string;
  driverCode: string;
  // IDR. 0 means the SPK has no travel allowance (has_travel_allowance = false).
  travelAllowance: number;
  withDeliveryOrder: boolean;
  // Only SPK that reached `done` own a work_order_volumes row.
  volume: VolumeMilli | null;
};

export type FilterKey =
  | "supplier"
  | "customer"
  | "driver"
  | "origin"
  | "destination"
  | "category"
  | "material";

export type ViewFilters = Partial<Record<FilterKey, string[]>>;

export type ReportView = {
  id: string;
  report: ReportKey;
  title: string;
  fromDaysAgo: number;
  toDaysAgo: number;
  filters: ViewFilters;
  quantityType?: QuantityType;
  // Self-check: the seed script aborts if the engine disagrees with the hand count.
  expectCount: number;
  note?: string;
};

export type Totals = {
  loadingTon: number;
  loadingM3: number;
  unloadingTon: number;
  unloadingM3: number;
  diffTon: number;
  diffM3: number;
  travelAllowance: number;
};
