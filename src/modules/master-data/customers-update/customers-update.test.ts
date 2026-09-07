import { describe, it, expect, beforeEach, mock } from "bun:test";
import { NotFoundError, ConflictError, ValidationError } from "@/lib/errors";
import { categories } from "@/db/schema";
import { hasColumnInChunks } from "@/test-utils/drizzle-condition";

let mockCustomerExists = false;
let mockCustomerInitialExists = false;
let mockCustomerInDb: Record<string, unknown> | null = null;
let mockCategoryInDb: Record<string, unknown> | null = null;

const mockUpdateCustomer = mock((id: string, patch: Record<string, unknown>) =>
  Promise.resolve([
    {
      id,
      code: "CUST0001",
      name: mockCustomerInDb?.name,
      inisial: mockCustomerInDb?.inisial,
      categoryId: mockCustomerInDb?.categoryId,
      category: mockCustomerInDb?.category,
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

const mockInvalidateCacheNamespace = mock((_pattern: string) => Promise.resolve());
const mockInvalidateCascadeCache = mock((_entity: string) => Promise.resolve());
mock.module("@/lib/cache", () => ({
  getCached: mock(() => Promise.resolve(null)),
  setCached: mock(() => Promise.resolve()),
  invalidateCacheNamespace: mockInvalidateCacheNamespace,
  invalidateCascadeCache: mockInvalidateCascadeCache,
}));

let selectCallCount = 0;

const mockDb = {
  transaction: (callback: (tx: unknown) => Promise<unknown>) => callback(mockDb),
  select: mock(() => {
    selectCallCount++;
    return {
      from: (table: unknown) => {
        let mockCapturedWhereCond: unknown = null;
        const limit = (_n: number) => {
          if (table === categories) {
            return Promise.resolve(mockCategoryInDb ? [mockCategoryInDb] : []);
          }
          if (selectCallCount === 1) {
            // Fetch current customer (findCustomerById, joined)
            return Promise.resolve(mockCustomerInDb ? [mockCustomerInDb] : []);
          }
          if (hasColumnInChunks(mockCapturedWhereCond, "inisial")) {
            return Promise.resolve(
              mockCustomerInitialExists
                ? [{ id: "other-id", name: "PT Duplicate", inisial: "PBI" }]
                : [],
            );
          }
          // Find duplicate name check
          if (mockCustomerExists) {
            return Promise.resolve([{ id: "other-id", name: "PT Duplicate" }]);
          }
          return Promise.resolve([]);
        };
        const whereChain = {
          where: (cond: unknown) => {
            mockCapturedWhereCond = cond;
            return { limit };
          },
        };
        return { innerJoin: () => whereChain, ...whereChain };
      },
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
    mockCustomerInitialExists = false;
    selectCallCount = 0;
    mockCustomerInDb = {
      id: "customer-uuid",
      code: "CUST0001",
      name: "PT PEMBANGUNAN BERKAH INDONESIA",
      inisial: "PBI",
      categoryId: "cat-uuid",
      category: "Perusahaan",
      isActive: true,
      createdAt: new Date("2026-01-05T08:00:00Z"),
      updatedAt: new Date("2026-01-05T08:00:00Z"),
    };
    mockCategoryInDb = {
      id: "cat-uuid",
      type: "customer",
      name: "Perusahaan",
      isActive: true,
    };
    mockUpdateCustomer.mockClear();
    mockAuditLog.mockClear();
    mockInvalidateCacheNamespace.mockClear();
    mockInvalidateCascadeCache.mockClear();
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

  it("throws ConflictError if customer initial is updated to an existing one", async () => {
    mockCustomerInitialExists = true;
    expect(
      customersUpdateService({
        id: "customer-uuid",
        payload: { inisial: "DUP" },
        actorId: "admin-uuid",
        ipAddress: "127.0.0.1",
      }),
    ).rejects.toThrow(ConflictError);
  });

  it("returns current customer row directly without audit if no fields are changed", async () => {
    const result = await customersUpdateService({
      id: "customer-uuid",
      payload: { name: "PT PEMBANGUNAN BERKAH INDONESIA" }, // Same name
      actorId: "admin-uuid",
      ipAddress: "127.0.0.1",
    });

    expect(result.name).toBe("PT PEMBANGUNAN BERKAH INDONESIA");
    expect(mockUpdateCustomer).not.toHaveBeenCalled();
    expect(mockAuditLog).not.toHaveBeenCalled();
    expect(mockInvalidateCascadeCache).toHaveBeenCalledWith("customers");
  });

  it("successfully updates customer and writes audit log with granular diff", async () => {
    const result = await customersUpdateService({
      id: "customer-uuid",
      payload: {
        name: "pt pembangunan berkah indah",
        inisial: "pbx",
      },
      actorId: "admin-uuid",
      ipAddress: "127.0.0.1",
    });

    expect(result.name).toBe("PT PEMBANGUNAN BERKAH INDAH");
    expect(result.inisial).toBe("PBX");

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
      name: "PT PEMBANGUNAN BERKAH INDONESIA",
      inisial: "PBI",
    });
    expect(auditArgs.afterState).toEqual({
      id: "customer-uuid",
      name: "PT PEMBANGUNAN BERKAH INDAH",
      inisial: "PBX",
    });

    expect(mockInvalidateCascadeCache).toHaveBeenCalledWith("customers");
  });

  it("updates category when valid UUID resolves to a different category", async () => {
    mockCategoryInDb = {
      id: "28da169f-c61e-4912-aa0c-25ed4f23f42f",
      type: "customer",
      name: "Perseorangan",
      isActive: true,
    };

    const result = await customersUpdateService({
      id: "customer-uuid",
      payload: {
        category: "28da169f-c61e-4912-aa0c-25ed4f23f42f",
      },
      actorId: "admin-uuid",
      ipAddress: "127.0.0.1",
    });

    expect(result.category).toBe("Perseorangan");
    expect(mockUpdateCustomer).toHaveBeenCalled();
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
    expect(auditArgs.beforeState).toEqual({
      id: "customer-uuid",
      category: "Perusahaan",
    });
    expect(auditArgs.afterState).toEqual({
      id: "customer-uuid",
      category: "Perseorangan",
    });

    expect(mockInvalidateCascadeCache).toHaveBeenCalledWith("customers");
  });

  it("throws ValidationError if category UUID does not match any category", async () => {
    mockCategoryInDb = null;

    expect(
      customersUpdateService({
        id: "customer-uuid",
        payload: {
          category: "00000000-0000-0000-0000-000000000000",
        },
        actorId: "admin-uuid",
        ipAddress: "127.0.0.1",
      }),
    ).rejects.toThrow(ValidationError);
  });

  it("returns current customer directly as no-op if category UUID resolves to the same category", async () => {
    mockCategoryInDb = {
      id: "cat-uuid",
      type: "customer",
      name: "Perusahaan",
      isActive: true,
    };

    const result = await customersUpdateService({
      id: "customer-uuid",
      payload: {
        category: "cat-uuid",
      },
      actorId: "admin-uuid",
      ipAddress: "127.0.0.1",
    });

    expect(result.category).toBe("Perusahaan");
    expect(mockUpdateCustomer).not.toHaveBeenCalled();
    expect(mockAuditLog).not.toHaveBeenCalled();
    expect(mockInvalidateCascadeCache).toHaveBeenCalledWith("customers");
  });
});
