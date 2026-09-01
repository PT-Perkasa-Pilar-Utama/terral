import { describe, it, expect, beforeEach, mock } from "bun:test";
import { NotFoundError } from "@/lib/errors";

let mockCustomerInDb: Record<string, unknown> | null = null;
const mockDeleteCustomer = mock((id: string) =>
  Promise.resolve([
    {
      id,
      isActive: false,
      code: "CUST0001_d_jpt6x5kw",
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

const mockDb = {
  transaction: (callback: (tx: unknown) => Promise<unknown>) => callback(mockDb),
  select: mock(() => {
    const limitFn = (_n: number) => Promise.resolve(mockCustomerInDb ? [mockCustomerInDb] : []);
    const whereFn = () => ({ limit: limitFn });
    const fromChain = {
      innerJoin: () => ({ where: whereFn }),
      where: whereFn,
    };
    return {
      from: () => fromChain,
    };
  }),
  update: () => ({
    set: (_patch: Record<string, unknown>) => ({
      where: (_cond: unknown) => ({
        returning: () => mockDeleteCustomer("customer-uuid"),
      }),
    }),
  }),
};

mock.module("@/db/client", () => ({
  db: mockDb,
}));

const { customersDeleteService } = await import("./customers-delete.service");

describe("customersDeleteService", () => {
  beforeEach(() => {
    mockCustomerInDb = {
      id: "customer-uuid",
      code: "CUST0001",
      name: "PT Pembangunan Berkah Indonesia",
      inisial: "PBI",
      category: "Perusahaan",
      isActive: true,
    };
    mockDeleteCustomer.mockClear();
    mockAuditLog.mockClear();
    mockInvalidateCacheNamespace.mockClear();
    mockInvalidateCascadeCache.mockClear();
  });

  it("throws NotFoundError if customer is missing", async () => {
    mockCustomerInDb = null;
    expect(
      customersDeleteService({
        id: "missing-uuid",
        actorId: "admin-uuid",
        ipAddress: "127.0.0.1",
      }),
    ).rejects.toThrow(NotFoundError);
  });

  it("successfully soft-deletes customer and writes audit log with null afterState", async () => {
    const result = await customersDeleteService({
      id: "customer-uuid",
      actorId: "admin-uuid",
      ipAddress: "127.0.0.1",
    });

    expect(result.id).toBe("customer-uuid");
    expect(result.is_active).toBe(false);

    expect(mockDeleteCustomer).toHaveBeenCalled();

    // Verify audit log
    expect(mockAuditLog).toHaveBeenCalledTimes(1);
    const auditArgs = (
      mockAuditLog.mock.calls[0] as unknown as [
        unknown,
        {
          action: string;
          entityType: string;
          beforeState: Record<string, unknown>;
          afterState: unknown;
        },
      ]
    )[1];
    expect(auditArgs.action).toBe("delete");
    expect(auditArgs.entityType).toBe("customer");
    expect(auditArgs.beforeState).toEqual({
      id: "customer-uuid",
      is_active: true,
      code: "CUST0001",
    });
    expect(auditArgs.afterState).toEqual({
      code: "CUST0001_d_jpt6x5kw",
    });

    expect(mockInvalidateCascadeCache).toHaveBeenCalledWith("customers");
  });
});
