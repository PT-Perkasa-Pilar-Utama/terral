import { describe, it, expect, beforeEach, mock } from "bun:test";

let mockCustomerExists = false;
let mockLastCustomerCode: string | null = null;
const mockInsertCustomer = mock(
  (vals: {
    code: string;
    name: string;
    inisial: string;
    category: string;
    address?: string | null;
    contact?: string | null;
  }) =>
    Promise.resolve([
      {
        id: "new-customer-uuid",
        code: vals.code,
        name: vals.name,
        inisial: vals.inisial,
        category: vals.category,
        address: vals.address ?? null,
        contact: vals.contact ?? null,
        isActive: true,
        createdAt: new Date("2026-01-05T08:00:00Z"),
        updatedAt: new Date("2026-01-05T08:00:00Z"),
      },
    ]),
);

const mockAuditLog = mock(() => Promise.resolve());
mock.module("@/modules/audit/audit.service", () => ({
  auditService: { log: mockAuditLog },
}));

const mockDb = {
  transaction: (callback: (tx: unknown) => Promise<unknown>) => callback(mockDb),
  select: mock((fields?: Record<string, unknown>) => {
    return {
      from: () => ({
        where: () => ({
          orderBy: () => ({
            limit: (_n: number) => {
              // If it's looking for max code (getNextCustomerCode)
              if (fields && "code" in fields) {
                return Promise.resolve(
                  mockLastCustomerCode ? [{ code: mockLastCustomerCode }] : [],
                );
              }
              // If it's looking for exact name (findCustomerByName)
              return Promise.resolve(mockCustomerExists ? [{ id: "existing-id" }] : []);
            },
          }),
          limit: (_n: number) => {
            return Promise.resolve(mockCustomerExists ? [{ id: "existing-id" }] : []);
          },
        }),
      }),
    };
  }),
  insert: () => ({
    values: (vals: {
      code: string;
      name: string;
      inisial: string;
      category: string;
      address?: string | null;
      contact?: string | null;
    }) => ({
      returning: () => mockInsertCustomer(vals),
    }),
  }),
};

mock.module("@/db/client", () => ({
  db: mockDb,
}));

const { customersCreateService } = await import("./customers-create.service");

describe("customersCreateService", () => {
  beforeEach(() => {
    mockCustomerExists = false;
    mockLastCustomerCode = null;
    mockInsertCustomer.mockClear();
    mockAuditLog.mockClear();
  });

  const validPayload = {
    name: "PT Pembangunan Berkah Indonesia",
    inisial: "PBI",
    category: "Perusahaan",
    address: "Jl. Sudirman No. 1, Jakarta",
    contact: "Bapak Budi",
  };

  it("throws ConflictError if customer name already exists", async () => {
    mockCustomerExists = true;
    expect(
      customersCreateService({
        payload: validPayload,
        actorId: "admin-uuid",
        ipAddress: "127.0.0.1",
      }),
    ).rejects.toThrow();
  });

  it("successfully generates next CUSTXXXX code and inserts customer with audit log", async () => {
    mockLastCustomerCode = "CUST0042";

    const result = await customersCreateService({
      payload: validPayload,
      actorId: "admin-uuid",
      ipAddress: "127.0.0.1",
    });

    expect(result.code).toBe("CUST0043");
    expect(result.name).toBe("PT Pembangunan Berkah Indonesia");
    expect(result.inisial).toBe("PBI");
    expect(result.category).toBe("Perusahaan");
    expect(result.is_active).toBe(true);

    expect(mockInsertCustomer.mock.calls).toHaveLength(1);
    const calls = mockInsertCustomer.mock.calls;
    const firstCall = calls[0] as [{ code: string }] | undefined;
    expect(firstCall?.[0]?.code).toBe("CUST0043");

    // Verify audit log
    expect(mockAuditLog.mock.calls).toHaveLength(1);
    const auditArgs = (
      mockAuditLog.mock.calls[0] as unknown as [
        unknown,
        {
          action: string;
          entityType: string;
          beforeState: unknown;
          afterState: { code: string; name: string; inisial: string };
        },
      ]
    )[1];
    expect(auditArgs.action).toBe("create");
    expect(auditArgs.entityType).toBe("customer");
    expect(auditArgs.beforeState).toBeNull();
    expect(auditArgs.afterState?.code).toBe("CUST0043");
    expect(auditArgs.afterState?.name).toBe("PT Pembangunan Berkah Indonesia");
  });

  it("starts at CUST0001 if no prior customer codes exist", async () => {
    mockLastCustomerCode = null;

    const result = await customersCreateService({
      payload: validPayload,
      actorId: "admin-uuid",
      ipAddress: "127.0.0.1",
    });

    expect(result.code).toBe("CUST0001");
  });
});
