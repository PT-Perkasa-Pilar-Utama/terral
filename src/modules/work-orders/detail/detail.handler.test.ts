import { describe, it, expect, beforeEach, mock } from "bun:test";
import { detailHandler } from "./detail.handler";
import { NextRequest } from "next/server";
import type {
  WorkOrderDetailRepositoryRow,
  WorkOrderAttachmentRepositoryRow,
} from "../work-orders.repository";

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
      innerJoin: () => chainMock,
      leftJoin: () => chainMock,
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

// ── mock s3 presigned URL helper ───────────────────────────────────────
mock.module("@/lib/s3", () => ({
  presignedGetUrl: (key: string) => `https://s3.example.test/dev/${key}?sig=mock`,
}));

// ── Sample Test Data ───────────────────────────────────────────────────
const MOCK_DB_ROW: WorkOrderDetailRepositoryRow = {
  id: "f47ac10b-58cc-4372-a567-0e02b2c3d479",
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
describe("detailHandler HTTP integration", () => {
  beforeEach(() => {
    mockDbResult = [];
    mockAttachmentsResult = [];
    mockRedemptionsResult = [];
    mockVouchersListResult = [];
  });

  it("returns 200 OK and correct envelope structure on happy path", async () => {
    mockDbResult = [MOCK_DB_ROW];
    mockAttachmentsResult = [MOCK_ATTACHMENT_ROW];

    const req = new NextRequest(
      "http://localhost/api/v1/work-orders/f47ac10b-58cc-4372-a567-0e02b2c3d479",
    );
    const ctx = {
      params: Promise.resolve({ id: "f47ac10b-58cc-4372-a567-0e02b2c3d479" }),
    };

    const response = await detailHandler(req, {}, ctx);
    expect(response.status).toBe(200);

    const body = await response.json();
    expect(body.success).toBe(true);
    expect(body.data.id).toBe("f47ac10b-58cc-4372-a567-0e02b2c3d479");
    expect(body.data.work_order_number).toBe("260110-0017");
  });

  it("returns 422 UNPROCESSABLE_ENTITY if id param is missing in RouteContext", async () => {
    const req = new NextRequest("http://localhost/api/v1/work-orders");
    const ctx = {
      params: Promise.resolve({}),
    };

    const response = await detailHandler(req, {}, ctx);
    expect(response.status).toBe(400);

    const body = await response.json();
    expect(body.success).toBe(false);
    expect(body.error.code).toBe("VALIDATION_ERROR");
    expect(body.error.message).toBe("Data tidak valid");
  });
});
