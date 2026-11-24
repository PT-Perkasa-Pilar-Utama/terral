import { describe, it, expect, beforeEach, mock } from "bun:test";
import { ConflictError, ValidationError } from "@/lib/errors";
import { hasColumnInChunks } from "@/test-utils/drizzle-condition";

let mockCustomerCodeExists = false;
let mockLastCustomerCode: string | null = "CUST0005";
let mockUpdateError: unknown = null;
let mockCustomerInDb: Record<string, unknown> | null = null;

const mockUpdateCustomer = mock((id: string, patch: Record<string, unknown>) => {
  if (mockUpdateError) {
    return Promise.reject(mockUpdateError);
  }
  return Promise.resolve([
    {
      id,
      code: "CUST0004",
      name: mockCustomerInDb?.name,
      inisial: mockCustomerInDb?.inisial,
      categoryId: mockCustomerInDb?.categoryId,
      category: mockCustomerInDb?.category,
      isActive: true,
      createdAt: new Date("2026-01-05T08:00:00Z"),
      updatedAt: new Date("2026-01-05T08:30:00Z"),
      ...patch,
    },
  ]);
});

const mockAuditLog = mock((_tx: unknown, _entry: Record<string, unknown>) => Promise.resolve());
mock.module("@/modules/audit/audit.service", () => ({
  auditService: { log: mockAuditLog },
}));

const mockInvalidateCascadeCache = mock((_entity: string) => Promise.resolve());
mock.module("@/lib/cache", () => ({
  getCached: mock(() => Promise.resolve(null)),
  setCached: mock(() => Promise.resolve()),
  invalidateCacheNamespace: mock(() => Promise.resolve()),
  invalidateCascadeCache: mockInvalidateCascadeCache,
}));

let selectCallCount = 0;

const mockDb = {
  transaction: (callback: (tx: unknown) => Promise<unknown>) => callback(mockDb),
  select: mock(() => {
    selectCallCount++;
    return {
      from: () => {
        let mockCapturedWhereCond: unknown = null;
        const limit = (_n: number) => {
          if (selectCallCount === 1) {
            return Promise.resolve(mockCustomerInDb ? [mockCustomerInDb] : []);
          }
          if (hasColumnInChunks(mockCapturedWhereCond, "code")) {
            return Promise.resolve(mockCustomerCodeExists ? [{ id: "other-customer-id" }] : []);
          }
          return Promise.resolve([]);
        };
        const whereChain = {
          where: (cond: unknown) => {
            mockCapturedWhereCond = cond;
            return {
              orderBy: () => ({
                limit: () =>
                  Promise.resolve(mockLastCustomerCode ? [{ code: mockLastCustomerCode }] : []),
              }),
              limit,
            };
          },
        };
        return { innerJoin: () => whereChain, ...whereChain };
      },
    };
  }),
  update: () => ({
    set: (patch: Record<string, unknown>) => ({
      where: () => ({
        returning: () => mockUpdateCustomer("customer-uuid", patch),
      }),
    }),
  }),
};

mock.module("@/db/client", () => ({
  db: mockDb,
}));

const { customersUpdateService } = await import("./customers-update.service");

describe("customersUpdateService - code gap filling", () => {
  beforeEach(() => {
    mockCustomerCodeExists = false;
    mockLastCustomerCode = "CUST0005";
    mockUpdateError = null;
    selectCallCount = 0;
    mockCustomerInDb = {
      id: "customer-uuid",
      code: "CUST0004",
      name: "PT PEMBANGUNAN BERKAH INDONESIA",
      inisial: "PBI",
      categoryId: "cat-uuid",
      category: "Perusahaan",
      isActive: true,
      createdAt: new Date("2026-01-05T08:00:00Z"),
      updatedAt: new Date("2026-01-05T08:00:00Z"),
    };
    mockUpdateCustomer.mockClear();
    mockAuditLog.mockClear();
    mockInvalidateCascadeCache.mockClear();
  });

  it("updates customer code to a valid gap-filling code and logs audit diff", async () => {
    const result = await customersUpdateService({
      id: "customer-uuid",
      payload: { code: "CUST0002" },
      actorId: "admin-uuid",
      ipAddress: "127.0.0.1",
    });

    expect(result.code).toBe("CUST0002");
    expect(mockUpdateCustomer).toHaveBeenCalledTimes(1);
    expect(mockAuditLog).toHaveBeenCalledTimes(1);
    const auditCall = mockAuditLog.mock.calls[0];
    const auditPayload =
      Array.isArray(auditCall) && auditCall.length > 1 ? auditCall[1] : undefined;
    expect(auditPayload).toMatchObject({
      action: "update",
      entityType: "customer",
      beforeState: { id: "customer-uuid", code: "CUST0004" },
      afterState: { id: "customer-uuid", code: "CUST0002" },
    });
  });

  it("treats unchanged customer code as no-op without calling roller or update", async () => {
    const result = await customersUpdateService({
      id: "customer-uuid",
      payload: { code: "CUST0004" },
      actorId: "admin-uuid",
      ipAddress: "127.0.0.1",
    });

    expect(result.code).toBe("CUST0004");
    expect(mockUpdateCustomer).not.toHaveBeenCalled();
    expect(mockAuditLog).not.toHaveBeenCalled();
    expect(mockInvalidateCascadeCache).toHaveBeenCalledWith("customers");
  });

  it("rejects gap-filling code <= 0 on customer update", async () => {
    await expect(
      customersUpdateService({
        id: "customer-uuid",
        payload: { code: "CUST0000" },
        actorId: "admin-uuid",
        ipAddress: "127.0.0.1",
      }),
    ).rejects.toThrow(ValidationError);
  });

  it("rejects gap-filling code >= nextNumber on customer update", async () => {
    await expect(
      customersUpdateService({
        id: "customer-uuid",
        payload: { code: "CUST0006" },
        actorId: "admin-uuid",
        ipAddress: "127.0.0.1",
      }),
    ).rejects.toThrow(ValidationError);
  });

  it("throws ConflictError if updated code is used by another active customer", async () => {
    mockCustomerCodeExists = true;
    await expect(
      customersUpdateService({
        id: "customer-uuid",
        payload: { code: "CUST0002" },
        actorId: "admin-uuid",
        ipAddress: "127.0.0.1",
      }),
    ).rejects.toThrow(ConflictError);
  });

  it("maps concurrent ux_customers_code violation on update to ConflictError", async () => {
    mockUpdateError = Object.assign(new Error("Failed query"), {
      cause: Object.assign(new Error("duplicate key"), {
        code: "ERR_POSTGRES_SERVER_ERROR",
        errno: "23505",
        constraint: "ux_customers_code",
      }),
    });

    await expect(
      customersUpdateService({
        id: "customer-uuid",
        payload: { code: "CUST0002" },
        actorId: "admin-uuid",
        ipAddress: "127.0.0.1",
      }),
    ).rejects.toThrow(ConflictError);
  });
});
