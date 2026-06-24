import { describe, it, expect, beforeEach, mock } from "bun:test";
import { NotFoundError, ConflictError } from "@/lib/errors";

let mockCustomerExists = false;
let mockCustomerInDb: Record<string, unknown> | null = null;
const mockUpdateCustomer = mock((id: string, patch: Record<string, unknown>) =>
  Promise.resolve([
    {
      id,
      code: "CUST0001",
      name: mockCustomerInDb?.name,
      inisial: mockCustomerInDb?.inisial,
      category: mockCustomerInDb?.category,
      address: mockCustomerInDb?.address,
      contact: mockCustomerInDb?.contact,
      isActive: true,
      createdAt: new Date("2026-01-05T08:00:00Z"),
      updatedAt: new Date("2026-01-05T08:30:00Z"),
      ...patch,
    },
  ]),
);

const mockAuditLog = mock(() => Promise.resolve());
mock.module("@/modules/audit/audit.service", () => ({
  auditService: { log: mockAuditLog },
}));

let selectCallCount = 0;

const mockDb = {
  transaction: (callback: (tx: unknown) => Promise<unknown>) => callback(mockDb),
  select: mock(() => {
    selectCallCount++;
    return {
      from: () => ({
        where: () => ({
          limit: (_n: number) => {
            if (selectCallCount === 1) {
              // Fetch current customer
              return Promise.resolve(mockCustomerInDb ? [mockCustomerInDb] : []);
            }
            // Find duplicate name check
            if (mockCustomerExists) {
              return Promise.resolve([{ id: "other-id", name: "PT Duplicate" }]);
            }
            return Promise.resolve([]);
          },
        }),
      }),
    };
  }),
  update: () => ({
    set: (patch: Record<string, unknown>) => ({
      where: (_cond: unknown) => ({
        returning: () => mockUpdateCustomer("customer-uuid", patch),
      }),
    }),
  }),
};

mock.module("@/db/client", () => ({
  db: mockDb,
}));

const { customersUpdateService } = await import("./customers-update.service");

describe("customersUpdateService", () => {
  beforeEach(() => {
    mockCustomerExists = false;
    selectCallCount = 0;
    mockCustomerInDb = {
      id: "customer-uuid",
      code: "CUST0001",
      name: "PT Pembangunan Berkah Indonesia",
      inisial: "PBI",
      category: "Perusahaan",
      address: "Jl. Sudirman No. 1, Jakarta",
      contact: "Bapak Budi",
      isActive: true,
      createdAt: new Date("2026-01-05T08:00:00Z"),
      updatedAt: new Date("2026-01-05T08:00:00Z"),
    };
    mockUpdateCustomer.mockClear();
    mockAuditLog.mockClear();
  });

  it("throws NotFoundError if customer is missing", async () => {
    mockCustomerInDb = null;
    expect(
      customersUpdateService({
        id: "missing-uuid",
        payload: { name: "PT New Name" },
        actorId: "admin-uuid",
        ipAddress: "127.0.0.1",
      }),
    ).rejects.toThrow(NotFoundError);
  });

  it("throws ConflictError if customer name is updated to an existing one", async () => {
    mockCustomerExists = true;
    expect(
      customersUpdateService({
        id: "customer-uuid",
        payload: { name: "PT Duplicate" },
        actorId: "admin-uuid",
        ipAddress: "127.0.0.1",
      }),
    ).rejects.toThrow(ConflictError);
  });

  it("returns current customer row directly without audit if no fields are changed", async () => {
    const result = await customersUpdateService({
      id: "customer-uuid",
      payload: { name: "PT Pembangunan Berkah Indonesia" }, // Same name
      actorId: "admin-uuid",
      ipAddress: "127.0.0.1",
    });

    expect(result.name).toBe("PT Pembangunan Berkah Indonesia");
    expect(mockUpdateCustomer).not.toHaveBeenCalled();
    expect(mockAuditLog).not.toHaveBeenCalled();
  });

  it("successfully updates customer and writes audit log with granular diff", async () => {
    const result = await customersUpdateService({
      id: "customer-uuid",
      payload: {
        name: "PT Pembangunan Berkah Indah",
        contact: "Ibu Sinta",
      },
      actorId: "admin-uuid",
      ipAddress: "127.0.0.1",
    });

    expect(result.name).toBe("PT Pembangunan Berkah Indah");
    expect(result.contact).toBe("Ibu Sinta");

    expect(mockUpdateCustomer).toHaveBeenCalled();

    // Verify audit log
    expect(mockAuditLog).toHaveBeenCalledTimes(1);
    const auditArgs = (
      mockAuditLog.mock.calls[0] as unknown as [
        unknown,
        {
          action: string;
          entityType: string;
          beforeState: Record<string, unknown>;
          afterState: Record<string, unknown>;
        },
      ]
    )[1];
    expect(auditArgs.action).toBe("update");
    expect(auditArgs.entityType).toBe("customer");
    expect(auditArgs.beforeState).toEqual({
      id: "customer-uuid",
      name: "PT Pembangunan Berkah Indonesia",
      contact: "Bapak Budi",
    });
    expect(auditArgs.afterState).toEqual({
      id: "customer-uuid",
      name: "PT Pembangunan Berkah Indah",
      contact: "Ibu Sinta",
    });
  });
});
