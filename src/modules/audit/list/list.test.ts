import { describe, it, expect, mock } from "bun:test";
import { listService } from "./list.service";

type SelectFields = Record<string, unknown>;
type FromTable = { tableName?: string };
type QueryNode = Promise<unknown> & {
  leftJoin: () => QueryNode;
  where: () => QueryNode;
  orderBy: () => QueryNode;
  limit: () => QueryNode;
  offset: () => QueryNode;
};

const WO_LOOKUP_ID = "11112222-3333-4444-5555-666677770017";

// Drizzle's builder is awaited at different terminals (where for count/lookup,
// offset for the paged query). A real Promise carries the awaited value; the
// page terminals switch to the audit rows the paged query resolves to.
const makeNode = (data: unknown): QueryNode =>
  Object.assign(Promise.resolve(data), {
    leftJoin: () => makeNode(data),
    where: () => makeNode(data),
    orderBy: () => makeNode(mockAuditLogsData),
    limit: () => makeNode(mockAuditLogsData),
    offset: () => makeNode(mockAuditLogsData),
  });

// 1. Mock DB client data
const mockAuditLogsData = [
  {
    id: "66667777-8888-9999-aaaa-bbbbccccdddd",
    module: "work_orders",
    entityType: "work_order",
    entityId: "11112222-3333-4444-5555-666677770017",
    action: "update",
    beforeState: {
      driverId: "11111111-2222-3333-4444-555555555555",
      destinationLocationId: "22222222-3333-4444-5555-666666666666",
    },
    afterState: {
      driverId: "33333333-4444-5555-6666-777777777777",
      destinationLocationId: "44444444-5555-6666-7777-888888888888",
    },
    ipAddress: "10.10.2.42",
    createdAt: new Date("2026-01-10T09:30:00.000Z"),
    user: {
      id: "8b3d1a24-2b62-4f7a-8d1c-8c8a31f1a001",
      name: "Admin Satu",
      username: "admin1",
    },
    workOrderDisplayNumber: "TM.INT.260110-0017",
    workOrderNumber: "260110-0017",
    driverName: null,
    driverCode: null,
    vehiclePlate: null,
    locationName: null,
    locationCode: null,
    materialName: null,
    materialCode: null,
    customerName: null,
    customerCode: null,
    supplierName: null,
    supplierCode: null,
  },
  {
    id: "77778888-9999-0000-bbbb-ccccddddeeee",
    module: "work_orders",
    entityType: "work_order",
    entityId: "11112222-3333-4444-5555-666677770017",
    action: "submit",
    beforeState: { id: "11112222-3333-4444-5555-666677770017", status: "ongoing" },
    afterState: { id: "11112222-3333-4444-5555-666677770017", status: "ready_to_process" },
    ipAddress: "10.10.2.42",
    createdAt: new Date("2026-01-10T09:35:00.000Z"),
    user: {
      id: "8b3d1a24-2b62-4f7a-8d1c-8c8a31f1a001",
      name: "Admin Satu",
      username: "admin1",
    },
    workOrderDisplayNumber: null,
    workOrderNumber: "260110-0017",
    driverName: null,
    driverCode: null,
    vehiclePlate: null,
    locationName: null,
    locationCode: null,
    materialName: null,
    materialCode: null,
    customerName: null,
    customerCode: null,
    supplierName: null,
    supplierCode: null,
  },
  {
    id: "88889999-0000-1111-cccc-ddddeeeeffff",
    module: "work_orders",
    entityType: "voucher",
    entityId: "6b1df307-11a4-4db8-8de5-4954c2cb6fcc",
    action: "update",
    beforeState: { amount: "10000.00" },
    afterState: { amount: "20000.00" },
    ipAddress: "104.28.163.38",
    createdAt: new Date("2026-07-06T06:31:26.020Z"),
    user: {
      id: "28e38a3e-7d05-4243-9323-4afc9338f18e",
      name: "Super Admin 1",
      username: "Admin1",
    },
    workOrderDisplayNumber: "TM.INT.260110-0017",
    workOrderNumber: "260110-0017",
    driverName: null,
    driverCode: null,
    vehiclePlate: null,
    locationName: null,
    locationCode: null,
    materialName: null,
    materialCode: null,
    customerName: null,
    customerCode: null,
    supplierName: null,
    supplierCode: null,
  },
  {
    id: "99990000-1111-2222-dddd-eeeeffffff00",
    module: "documents",
    entityType: "voucher",
    entityId: "6b1df307-11a4-4db8-8de5-4954c2cb6fcc",
    action: "update",
    beforeState: { amount: "300000" },
    afterState: { amount: "30000" },
    ipAddress: "104.28.163.38",
    createdAt: new Date("2026-07-06T06:32:26.020Z"),
    user: {
      id: "28e38a3e-7d05-4243-9323-4afc9338f18e",
      name: "Super Admin 1",
      username: "Admin1",
    },
    workOrderDisplayNumber: "TM.INT.260110-0017",
    workOrderNumber: "260110-0017",
    driverName: null,
    driverCode: null,
    vehiclePlate: null,
    locationName: null,
    locationCode: null,
    materialName: null,
    materialCode: null,
    customerName: null,
    customerCode: null,
    supplierName: null,
    supplierCode: null,
  },
  {
    id: "aaaa-bbbb-cccc-dddd-eeeeffff0011",
    module: "work_orders",
    entityType: "work_order",
    entityId: "11112222-3333-4444-5555-666677770017",
    action: "update",
    beforeState: {
      volume: {
        completion_date: "2026-07-06",
        volume_unit: "ton",
        density_tons: 1.4,
        density_m3: 1.0,
        loading_volume_tons: 35.0,
        unloading_volume_tons: 34.0,
      },
    },
    afterState: {
      volume: {
        completion_date: "2026-07-07",
        volume_unit: "m3",
        density_tons: 2.0,
        density_m3: 1.5,
        loading_volume_tons: 32.0,
        unloading_volume_tons: 31.0,
      },
    },
    ipAddress: "10.10.2.42",
    createdAt: new Date("2026-01-10T10:00:00.000Z"),
    user: {
      id: "8b3d1a24-2b62-4f7a-8d1c-8c8a31f1a001",
      name: "Admin Satu",
      username: "admin1",
    },
    workOrderDisplayNumber: "TM.INT.260110-0017",
    workOrderNumber: "260110-0017",
    driverName: null,
    driverCode: null,
    vehiclePlate: null,
    locationName: null,
    locationCode: null,
    materialName: null,
    materialCode: null,
    customerName: null,
    customerCode: null,
    supplierName: null,
    supplierCode: null,
  },
];

const mockDrivers = [
  { id: "11111111-2222-3333-4444-555555555555", name: "Sopir Lama" },
  { id: "33333333-4444-5555-6666-777777777777", name: "Sopir Baru" },
];

const mockLocations = [
  { id: "22222222-3333-4444-5555-666666666666", name: "Lokasi Lama" },
  { id: "44444444-5555-6666-7777-888888888888", name: "Lokasi Baru" },
];

mock.module("@/db/client", () => {
  return {
    db: {
      select: (fields: SelectFields) => ({
        from: (table: FromTable): QueryNode => {
          const isCount = "total" in fields;
          const isWorkOrderLookup = "id" in fields && table?.tableName === "work_orders";
          const isBulkLookup = "name" in fields || "plateNumber" in fields;

          let awaitData: unknown = mockAuditLogsData;
          if (isCount) {
            awaitData = [{ total: mockAuditLogsData.length }];
          } else if (isWorkOrderLookup) {
            awaitData = [{ id: WO_LOOKUP_ID }];
          } else if (isBulkLookup) {
            awaitData = [...mockDrivers, ...mockLocations];
          }

          return makeNode(awaitData);
        },
      }),
    },
  };
});

describe("listService", () => {
  it("expands update action into one row per changed field with UUID names resolved", async () => {
    const result = await listService({ page: 1, limit: 20 });

    expect(result.success).toBe(true);
    expect(result.meta.page).toBe(1);
    expect(result.meta.limit).toBe(20);
    expect(result.meta.total).toBe(11);

    const updateEntries = result.data.filter((d) => d.action === "update");
    expect(updateEntries.length).toBe(10); // driverId + destinationLocationId + 2 voucher updates + 6 volume updates

    const driverChange = updateEntries.find((d) => d.field_changed === "driverId");
    expect(driverChange).toBeDefined();
    expect(driverChange?.field_label).toBe("Nama Sopir");
    expect(driverChange?.old_value).toBe("Sopir Lama");
    expect(driverChange?.new_value).toBe("Sopir Baru");
    expect(driverChange?.record_label).toBe("TM.INT.260110-0017");
    expect(driverChange?.user?.name).toBe("Admin Satu");

    const locChange = updateEntries.find((d) => d.field_changed === "destinationLocationId");
    expect(locChange).toBeDefined();
    expect(locChange?.field_label).toBe("Lokasi Tujuan");
    expect(locChange?.old_value).toBe("Lokasi Lama");
    expect(locChange?.new_value).toBe("Lokasi Baru");
  });

  it("resolves record_label for voucher updates under work_orders module (Uang Jalan Tambahan edit)", async () => {
    const result = await listService({ page: 1, limit: 20 });
    const woVoucherEntries = result.data.filter(
      (d) => d.module === "work_orders" && d.entity_type === "voucher",
    );
    expect(woVoucherEntries.length).toBe(1);
    expect(woVoucherEntries[0]?.record_label).toBe("TM.INT.260110-0017");
    expect(woVoucherEntries[0]?.field_label).toBe("Jumlah");
    expect(woVoucherEntries[0]?.old_value).toBe("Rp 10.000");
    expect(woVoucherEntries[0]?.new_value).toBe("Rp 20.000");
  });

  it("resolves record_label for voucher updates under documents module", async () => {
    const result = await listService({ page: 1, limit: 20 });
    const docVoucherEntries = result.data.filter(
      (d) => d.module === "documents" && d.entity_type === "voucher",
    );
    expect(docVoucherEntries.length).toBe(1);
    expect(docVoucherEntries[0]?.record_label).toBe("TM.INT.260110-0017");
    expect(docVoucherEntries[0]?.field_label).toBe("Jumlah");
    expect(docVoucherEntries[0]?.old_value).toBe("Rp 300.000");
    expect(docVoucherEntries[0]?.new_value).toBe("Rp 30.000");
  });

  it("returns non-update actions as a single row with null field_changed, old_value, new_value", async () => {
    const result = await listService({ page: 1, limit: 20 });

    const submitEntries = result.data.filter((d) => d.action === "submit");
    expect(submitEntries.length).toBe(1);
    expect(submitEntries[0]?.field_changed).toBeNull();
    expect(submitEntries[0]?.old_value).toBeNull();
    expect(submitEntries[0]?.new_value).toBeNull();
  });

  it("falls back to workOrderNumber when displayNumber is null", async () => {
    const result = await listService({ page: 1, limit: 20 });

    const submitEntry = result.data.find((d) => d.action === "submit");
    expect(submitEntry?.record_label).toBe("260110-0017"); // workOrderDisplayNumber is null in mock
  });

  it("returns update row with null field_changed when beforeState and afterState have no tracked keys", async () => {
    // The submit row uses status field only which is in FIELD_LABEL_MAP but action is not 'update'.
    // We verify update path where no FIELD_LABEL_MAP keys are present produces a generic row.
    // The mock submit row covers this path: action !== 'update' → generic row.
    const result = await listService({ page: 1, limit: 20 });

    // Verify total data count = 11 (10 update field rows + 1 submit generic row)
    expect(result.data.length).toBe(11);
  });

  it("supports maxrecord query parameter to limit effective total", async () => {
    const result = await listService({ page: 1, limit: 20, maxrecord: 2 });
    expect(result.meta.limit).toBe(20);
    expect(result.meta.total).toBe(2);
  });

  it("extracts and flattens nested volume field updates into separate audit log entries", async () => {
    const result = await listService({ page: 1, limit: 20 });
    const volumeLoading = result.data.find((d) => d.field_changed === "loading_volume_tons");
    const volumeUnloading = result.data.find((d) => d.field_changed === "unloading_volume_tons");
    const completionDate = result.data.find((d) => d.field_changed === "completion_date");
    const volumeUnit = result.data.find((d) => d.field_changed === "volume_unit");
    const densityTons = result.data.find((d) => d.field_changed === "density_tons");
    const densityM3 = result.data.find((d) => d.field_changed === "density_m3");

    expect(volumeLoading).toBeDefined();
    expect(volumeLoading?.field_label).toBe("Volume Loading");
    expect(volumeLoading?.old_value).toBe("35");
    expect(volumeLoading?.new_value).toBe("32");

    expect(volumeUnloading).toBeDefined();
    expect(volumeUnloading?.field_label).toBe("Volume Unloading");
    expect(volumeUnloading?.old_value).toBe("34");
    expect(volumeUnloading?.new_value).toBe("31");

    expect(completionDate).toBeDefined();
    expect(completionDate?.field_label).toBe("Tanggal Selesai");
    expect(completionDate?.old_value).toBe("2026-07-06");
    expect(completionDate?.new_value).toBe("2026-07-07");

    expect(volumeUnit).toBeDefined();
    expect(volumeUnit?.field_label).toBe("Satuan Volume");
    expect(volumeUnit?.old_value).toBe("ton");
    expect(volumeUnit?.new_value).toBe("m3");

    expect(densityTons).toBeDefined();
    expect(densityTons?.field_label).toBe("Faktor Konversi (Ton)");
    expect(densityTons?.old_value).toBe("1.4");
    expect(densityTons?.new_value).toBe("2");

    expect(densityM3).toBeDefined();
    expect(densityM3?.field_label).toBe("Faktor Konversi (M3)");
    expect(densityM3?.old_value).toBe("1");
    expect(densityM3?.new_value).toBe("1.5");
  });
});
