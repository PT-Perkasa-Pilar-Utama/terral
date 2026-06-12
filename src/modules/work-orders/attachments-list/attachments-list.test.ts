import { describe, it, expect, mock, beforeEach } from "bun:test";
import { NotFoundError } from "@/lib/errors";

let mockWorkOrder: unknown = null;
let mockAttachments: unknown[] = [];
let hasJoins = false;

// eslint-disable-next-line unicorn/no-thenable
mock.module("@/db/client", () => {
  const chain = {
    select: () => chain,
    from: () => chain,
    innerJoin: () => {
      hasJoins = true;
      return chain;
    },
    leftJoin: () => {
      hasJoins = true;
      return chain;
    },
    where: () => chain,
    limit: () => chain,
    // eslint-disable-next-line unicorn/no-thenable
    then: (resolve: (val: unknown) => void, reject?: (err: unknown) => void) => {
      let res;
      if (hasJoins) {
        res = mockWorkOrder ? [mockWorkOrder] : [];
      } else {
        res = mockAttachments;
      }
      hasJoins = false;
      return Promise.resolve(res).then(resolve, reject);
    },
  };
  return {
    db: chain,
  };
});

mock.module("@/lib/s3", () => ({
  presignedGetUrl: (key: string) => `https://s3.example.test/${key}`,
  putObject: mock(async () => {}),
  s3Key: (key: string) => `dev/${key}`,
  deleteObject: mock(async () => {}),
  __setS3ClientForTests: () => {},
}));

const { attachmentsListService } = await import("./attachments-list.service");

describe("attachmentsListService", () => {
  beforeEach(() => {
    mockWorkOrder = null;
    mockAttachments = [];
    hasJoins = false;
  });

  const BASE_WO = {
    id: "wo-uuid",
    workOrderNumber: "260110-0017",
    displayNumber: null,
    status: "ongoing" as const,
    orderDate: "2026-01-10",
    orderType: "trucking_material" as const,
    deliveryNoteNumber: "2600018",
    deliveryOrderNumber: "260006",
    hasTravelAllowance: true,
    travelAllowanceAmount: "500000.00",
    createdAt: new Date(),
    updatedAt: null,
    completedAt: null,
    vehicleType: "internal" as const,
    customer: { id: "cust-1", code: "PBI", name: "PT PBI" },
    material: { id: "mat-1", code: "SCR-B", name: "Screening Item B" },
    originLocation: { id: "loc-1", name: "Ciamis" },
    destinationLocation: { id: "loc-2", name: "Cianjur" },
    vehicle: { id: "veh-1", plateNumber: "B 9898 AKK" },
    driver: { id: "drv-1", name: "Yusuf" },
    primaryVoucher: null,
    additionalVoucher: null,
    volume: null,
  };

  it("throws NotFoundError if work order does not exist", async () => {
    mockWorkOrder = null;
    await expect(attachmentsListService({ workOrderId: "non-existent-uuid" })).rejects.toThrow(
      NotFoundError,
    );
  });

  it("lists all current attachments with presigned URLs", async () => {
    mockWorkOrder = BASE_WO;
    mockAttachments = [
      {
        id: "att-1",
        category: "surat_jalan_perusahaan",
        originalName: "sj.pdf",
        storedKey: "work-orders/260110-0017/sj.pdf",
        mimeType: "application/pdf",
        sizeBytes: 1024,
        version: 1,
        uploadedAt: new Date(),
      },
    ];

    const result = await attachmentsListService({ workOrderId: "wo-uuid" });

    expect(result).toHaveLength(1);
    expect(result[0]?.original_name).toBe("sj.pdf");
    expect(result[0]?.download_url).toContain("sj.pdf");
  });
});
