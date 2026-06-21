import { describe, it, expect, beforeEach, mock } from "bun:test";
import { detailService } from "./detail.service";
import { NotFoundError } from "@/lib/errors";
import type {
  WorkOrderDetailRepositoryRow,
  WorkOrderAttachmentRepositoryRow,
} from "../work-orders.repository";

// ── mock s3 presigned URL helper ───────────────────────────────────────
mock.module("@/lib/s3", () => ({
  presignedGetUrl: (key: string) => `https://s3.example.test/dev/${key}?sig=mock`,
}));

function getTableName(table: unknown): string {
  if (table && (typeof table === "object" || typeof table === "function")) {
    const symbols = Object.getOwnPropertySymbols(table);
    const nameSymbol = symbols.find((s) => s.toString() === "Symbol(drizzle:Name)");
    if (nameSymbol && nameSymbol in table) {
      const val = Reflect.get(table, nameSymbol);
      if (typeof val === "string") return val;
    }
  }
  return "";
}

// ── mock repository layer ──────────────────────────────────────────────
let mockDbResult: Record<string, unknown>[] = [];
let mockAttachmentsResult: Record<string, unknown>[] = [];

mock.module("@/db/client", () => {
  const selectMock = (_fields: unknown) => {
    return {
      from: (table: unknown) => {
        const tableName = getTableName(table);
        const chainMock: Record<string, unknown> = {
          innerJoin: () => chainMock,
          leftJoin: () => chainMock,
          where: () => chainMock,
          limit: () => chainMock,
          // eslint-disable-next-line unicorn/no-thenable
          then: (resolve: (val: unknown) => void) => {
            if (tableName === "work_orders") {
              return resolve(mockDbResult);
            }
            if (tableName === "work_order_attachments") {
              return resolve(mockAttachmentsResult);
            }
            return resolve([]);
          },
        };
        return chainMock;
      },
    };
  };

  return {
    db: { select: selectMock },
  };
});

// ── Sample Test Data ───────────────────────────────────────────────────
const MOCK_DB_ROW: WorkOrderDetailRepositoryRow = {
  id: "work-order-uuid-1",
  workOrderNumber: "260110-0017",
  displayNumber: "TM.INT.260110-0017",
  status: "done",
  orderDate: "2026-01-10",
  orderType: "trucking_material",
  deliveryNoteNumber: "2600018",
  deliveryOrderNumber: "260006",
  vehicleType: "internal",
  hasTravelAllowance: true,
  travelAllowanceAmount: "500000.00",
  createdAt: new Date("2026-01-10T09:15:00Z"),
  updatedAt: new Date("2026-01-11T16:20:00Z"),
  completedAt: new Date("2026-01-11T16:20:00Z"),
  customer: {
    id: "customer-uuid",
    code: "PBI",
    name: "PT Pembangunan Berkah Indonesia",
  },
  material: {
    id: "material-uuid",
    code: "SCR-B",
    name: "Screening Item B",
  },
  originLocation: {
    id: "loc-origin-uuid",
    name: "Ciamis",
  },
  destinationLocation: {
    id: "loc-dest-uuid",
    name: "Cianjur",
  },
  vehicle: {
    id: "vehicle-uuid",
    plateNumber: "B 9898 AKK",
  },
  driver: {
    id: "driver-uuid",
    name: "Yusuf",
  },
  primaryVoucher: {
    id: "voucher-primary-uuid",
    status: "redeemed",
    reprintCount: 0,
    issuedAt: new Date("2026-01-10T09:15:00Z"),
    redeemedAt: new Date("2026-01-10T10:00:00Z"),
  },
  additionalVoucher: {
    id: "voucher-additional-uuid",
    status: "active",
    amount: "100000.00",
    issuedAt: new Date("2026-01-10T12:30:00Z"),
    redeemedAt: null,
  },
  volume: {
    completionDate: "2026-01-11",
    volumeUnit: "ton",
    density: "1.400",
    loadingVolumeTons: "35.000",
    unloadingVolumeTons: "34.000",
    loadingVolumeM3: "25.000",
    unloadingVolumeM3: "24.290",
    volumeDifferenceTons: "1.000",
    volumeDifferenceM3: "0.710",
  },
};

const MOCK_ATTACHMENT_ROW: WorkOrderAttachmentRepositoryRow = {
  id: "attachment-uuid",
  category: "surat_jalan_perusahaan",
  originalName: "surat_jalan_perusahaan.pdf",
  storedKey: "work-orders/260110-0017/surat_jalan_perusahaan.pdf",
  mimeType: "application/pdf",
  sizeBytes: 2048576,
  version: 1,
  uploadedAt: new Date("2026-01-11T16:15:00Z"),
};

// ── Tests ──────────────────────────────────────────────────────────────
describe("detailService", () => {
  beforeEach(() => {
    mockDbResult = [];
    mockAttachmentsResult = [];
  });

  it("returns full dynamic details on a happy path query with vouchers, volume, and attachments", async () => {
    mockDbResult = [MOCK_DB_ROW];
    mockAttachmentsResult = [MOCK_ATTACHMENT_ROW];

    const result = await detailService("work-order-uuid-1");

    expect(result).toEqual({
      id: "work-order-uuid-1",
      work_order_number: "260110-0017",
      display_number: "TM.INT.260110-0017",
      status: "done",
      order_date: "2026-01-10",
      order_type: "trucking_material",
      customer: {
        id: "customer-uuid",
        code: "PBI",
        name: "PT Pembangunan Berkah Indonesia",
      },
      material: {
        id: "material-uuid",
        code: "SCR-B",
        name: "Screening Item B",
      },
      origin_location: {
        id: "loc-origin-uuid",
        name: "Ciamis",
      },
      destination_location: {
        id: "loc-dest-uuid",
        name: "Cianjur",
      },
      vehicle_type: "internal",
      vehicle: {
        id: "vehicle-uuid",
        plate_number: "B 9898 AKK",
      },
      driver: {
        id: "driver-uuid",
        name: "Yusuf",
      },
      delivery_note_number: "2600018",
      delivery_order_number: "260006",
      has_travel_allowance: true,
      travel_allowance_amount: 500000,
      additional_travel_allowance_amount: 100000,
      total_travel_allowance_amount: 600000,
      primary_voucher: {
        id: "voucher-primary-uuid",
        status: "redeemed",
        reprint_count: 0,
        issued_at: new Date("2026-01-10T09:15:00Z").toISOString(),
        redeemed_at: new Date("2026-01-10T10:00:00Z").toISOString(),
      },
      additional_voucher: {
        id: "voucher-additional-uuid",
        status: "active",
        amount: 100000,
        issued_at: new Date("2026-01-10T12:30:00Z").toISOString(),
        redeemed_at: null,
      },
      volume: {
        completion_date: "2026-01-11",
        volume_unit: "ton",
        density: 1.4,
        loading_volume_tons: 35,
        unloading_volume_tons: 34,
        loading_volume_m3: 25,
        unloading_volume_m3: 24.29,
        volume_difference_tons: 1,
        volume_difference_m3: 0.71,
      },
      attachments: [
        {
          id: "attachment-uuid",
          category: "surat_jalan_perusahaan",
          original_name: "surat_jalan_perusahaan.pdf",
          version: 1,
          uploaded_at: new Date("2026-01-11T16:15:00Z").toISOString(),
          download_url:
            "https://s3.example.test/dev/work-orders/260110-0017/surat_jalan_perusahaan.pdf?sig=mock",
        },
      ],
      created_at: new Date("2026-01-10T09:15:00Z").toISOString(),
      updated_at: new Date("2026-01-11T16:20:00Z").toISOString(),
      completed_at: new Date("2026-01-11T16:20:00Z").toISOString(),
    });
  });

  it("handles trucking_only where material is null", async () => {
    mockDbResult = [
      {
        ...MOCK_DB_ROW,
        orderType: "trucking_only",
        material: null,
      },
    ];

    const result = await detailService("work-order-uuid-1");
    expect(result.material).toBeNull();
    expect(result.order_type).toBe("trucking_only");
  });

  it("handles no vouchers and no volume seamlessly", async () => {
    mockDbResult = [
      {
        ...MOCK_DB_ROW,
        hasTravelAllowance: false,
        travelAllowanceAmount: "0.00",
        primaryVoucher: null,
        additionalVoucher: null,
        volume: null,
      },
    ];

    const result = await detailService("work-order-uuid-1");
    expect(result.primary_voucher).toBeNull();
    expect(result.additional_voucher).toBeNull();
    expect(result.volume).toBeNull();
    expect(result.travel_allowance_amount).toBe(0);
    expect(result.additional_travel_allowance_amount).toBe(0);
    expect(result.total_travel_allowance_amount).toBe(0);
  });

  it("throws NotFoundError when work order does not exist", async () => {
    mockDbResult = [];

    await expect(detailService("invalid-id")).rejects.toThrow(
      new NotFoundError("Surat Perintah Kerja tidak ditemukan"),
    );
  });
});
