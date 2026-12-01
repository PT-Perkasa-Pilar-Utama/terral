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
let mockRedemptionsResult: Record<string, unknown>[] = [];
let mockVouchersListResult: Record<string, unknown>[] = [];

mock.module("@/db/client", () => {
  const selectMock = (_fields: unknown) => {
    const chainMock: Record<string, unknown> = {
      from: (table: unknown) => {
        const tableName = getTableName(table);
        chainMock._tableName = tableName;
        return chainMock;
      },
      innerJoin: () => {
        chainMock._hasJoins = true;
        return chainMock;
      },
      leftJoin: () => {
        chainMock._hasJoins = true;
        return chainMock;
      },
      where: () => chainMock,
      limit: () => chainMock,
      orderBy: () => chainMock,
      // eslint-disable-next-line unicorn/no-thenable
      then: (resolve: (val: unknown) => void) => {
        const tableName = chainMock._tableName;
        if (tableName === "work_orders") {
          return resolve(mockDbResult);
        }
        if (tableName === "work_order_attachments") {
          return resolve(mockAttachmentsResult);
        }
        if (tableName === "voucher_redemptions") {
          return resolve(mockRedemptionsResult);
        }
        if (tableName === "vouchers") {
          if (chainMock._hasJoins) {
            return resolve(mockRedemptionsResult);
          }
          return resolve(mockVouchersListResult);
        }
        return resolve([]);
      },
    };
    return chainMock;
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
  submittedAt: new Date("2026-01-11T16:20:00Z"),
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
    qrToken: "voucher-1-token",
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
    volumeUnit: "ton",
    densityTons: "1.400",
    densityM3: "1.000",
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
    mockRedemptionsResult = [];
    mockVouchersListResult = [];
  });

  it("returns full dynamic details on a happy path query with vouchers, volume, and attachments", async () => {
    mockDbResult = [MOCK_DB_ROW];
    mockAttachmentsResult = [MOCK_ATTACHMENT_ROW];
    mockRedemptionsResult = [
      {
        id: "voucher-primary-uuid",
        type: "primary",
        amount: "500000.00",
        reprintCount: 0,
        issuedAt: new Date("2026-01-10T09:15:00Z"),
        status: "redeemed",
        redeemedAt: new Date("2026-01-10T10:00:00Z"),
        redeemedByName: "Dedi",
        workOrderNumber: "260110-0017",
        receivedByName: "Yusuf",
      },
      {
        id: "voucher-additional-uuid",
        type: "additional",
        amount: "100000.00",
        reprintCount: 1,
        issuedAt: new Date("2026-01-10T12:30:00Z"),
        status: "active",
        redeemedAt: null,
        redeemedByName: null,
        workOrderNumber: "260110-0017",
        receivedByName: "Yusuf",
      },
    ];
    mockVouchersListResult = [
      {
        id: "voucher-primary-uuid",
        workOrderId: "work-order-uuid-1",
        type: "primary",
        amount: "500000.00",
        qrToken: "token-1",
        status: "redeemed",
        reprintCount: 0,
        issuedBy: "user-uuid",
        issuedAt: new Date("2026-01-10T09:15:00Z"),
        redeemedAt: new Date("2026-01-10T10:00:00Z"),
      },
      {
        id: "voucher-additional-uuid",
        workOrderId: "work-order-uuid-1",
        type: "additional",
        amount: "100000.00",
        qrToken: "token-2",
        status: "active",
        reprintCount: 1,
        issuedBy: "user-uuid",
        issuedAt: new Date("2026-01-10T12:30:00Z"),
      },
    ];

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
        volume_unit: "ton",
        density_tons: 1.4,
        density_m3: 1,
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
      voucher_redemptions: [
        {
          id: "voucher-primary-uuid",
          type: "primary",
          voucher_number: "VCH-260110-0017",
          amount: 500000,
          reprint_count: 0,
          issued_at: new Date("2026-01-10T09:15:00Z").toISOString(),
          status: "redeemed",
          redeemed_at: new Date("2026-01-10T10:00:00Z").toISOString(),
          received_by_name: "Yusuf",
          redeemed_by_name: "Dedi",
        },
        {
          id: "voucher-additional-uuid",
          type: "additional",
          voucher_number: "VCH-260110-0017-T1",
          amount: 100000,
          reprint_count: 1,
          issued_at: new Date("2026-01-10T12:30:00Z").toISOString(),
          status: "active",
          redeemed_at: null,
          received_by_name: "Yusuf",
          redeemed_by_name: null,
        },
      ],
      total_vouchers_count: 3, // primary (reprintCount 0 + 1) + additional (reprintCount 1 + 1) = 1 + 2 = 3
      total_redemptions_count: 1,
      total_redeemed_amount: 500000,
      created_at: new Date("2026-01-10T09:15:00Z").toISOString(),
      updated_at: new Date("2026-01-11T16:20:00Z").toISOString(),
      submitted_at: new Date("2026-01-11T16:20:00Z").toISOString(),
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

  it("filters out invalidated vouchers from voucher_redemptions but still includes them in total_vouchers_count", async () => {
    mockDbResult = [MOCK_DB_ROW];
    mockRedemptionsResult = [
      {
        id: "v1",
        type: "primary",
        amount: "500000.00",
        reprintCount: 0,
        issuedAt: new Date("2026-01-10T09:15:00Z"),
        status: "redeemed",
        redeemedAt: new Date(),
        redeemedByName: "Kasir",
        workOrderNumber: "260110-0017",
        receivedByName: "Yusuf",
      },
      {
        id: "v2",
        type: "additional",
        amount: "100000.00",
        reprintCount: 0,
        issuedAt: new Date("2026-01-10T10:00:00Z"),
        status: "invalidated",
        redeemedAt: null,
        redeemedByName: null,
        workOrderNumber: "260110-0017",
        receivedByName: "Yusuf",
      },
      {
        id: "v3",
        type: "additional",
        amount: "150000.00",
        reprintCount: 1,
        issuedAt: new Date("2026-01-10T10:15:00Z"),
        status: "active",
        redeemedAt: null,
        redeemedByName: null,
        workOrderNumber: "260110-0017",
        receivedByName: "Yusuf",
      },
    ];

    const result = await detailService("work-order-uuid-1");

    // v2 (invalidated) should not be in the output array
    expect(result.voucher_redemptions).toHaveLength(2);
    expect(result.voucher_redemptions[0]?.id).toBe("v1");
    expect(result.voucher_redemptions[1]?.id).toBe("v3");

    // Total vouchers should be 4:
    // v1: 0 reprints -> 1
    // v2: 0 reprints -> 1
    // v3: 1 reprint -> 2
    // total = 1 + 1 + 2 = 4
    expect(result.total_vouchers_count).toBe(4);
  });
});
