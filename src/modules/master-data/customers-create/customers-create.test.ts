import { describe, it, expect, beforeEach, mock } from "bun:test";
import { categories } from "@/db/schema";
import { hasColumnInChunks } from "@/test-utils/drizzle-condition";

let mockCustomerExistsByName = false;
let mockCustomerExistsByInisial = false;
let mockLastCustomerCode: string | null = null;

const mockInsertCustomer = mock(
  (vals: { code: string; name: string; inisial: string; category: string }) =>
    Promise.resolve([
      {
        id: "new-customer-uuid",
        code: vals.code,
        name: vals.name,
        inisial: vals.inisial,
        category: vals.category,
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

const mockInvalidateCacheNamespace = mock((_pattern: string) => Promise.resolve());
const mockInvalidateCascadeCache = mock((_entity: string) => Promise.resolve());
mock.module("@/lib/cache", () => ({
  getCached: mock(() => Promise.resolve(null)),
  setCached: mock(() => Promise.resolve()),
  invalidateCacheNamespace: mockInvalidateCacheNamespace,
  invalidateCascadeCache: mockInvalidateCascadeCache,
}));

let mockCapturedWhereCond: unknown = null;

const mockDb = {
  transaction: (callback: (tx: unknown) => Promise<unknown>) => callback(mockDb),
  select: mock(() => {
    return {
      from: (table: unknown) => ({
        where: (cond: unknown) => {
          mockCapturedWhereCond = cond;
          return {
            orderBy: () => ({
              limit: (_n: number) => {
                // This limit is only called on the orderBy chain (getNextCustomerCode)
                return Promise.resolve(
                  mockLastCustomerCode ? [{ code: mockLastCustomerCode }] : [],
                );
              },
            }),
            limit: (_n: number) => {
              // Direct where().limit(): category resolver (categories) or name check (customers)
              if (table === categories) {
                return Promise.resolve([
                  { id: "cat-uuid", type: "customer", name: "Perusahaan", isActive: true },
                ]);
              }
              if (hasColumnInChunks(mockCapturedWhereCond, "inisial")) {
                return Promise.resolve(mockCustomerExistsByInisial ? [{ id: "existing-id" }] : []);
              }
              return Promise.resolve(mockCustomerExistsByName ? [{ id: "existing-id" }] : []);
            },
          };
        },
      }),
    };
  }),
  insert: () => ({
    values: (vals: { code: string; name: string; inisial: string; category: string }) => ({
      returning: () => mockInsertCustomer(vals),
    }),
  }),
};

mock.module("@/db/client", () => ({
  db: mockDb,
}));

import { getNextCustomerCode } from "../master-data-repository-impl/customers.queries";
const { customersCreateService } = await import("./customers-create.service");

describe("customersCreateService", () => {
  beforeEach(() => {
    mockCustomerExistsByName = false;
    mockCustomerExistsByInisial = false;
    mockLastCustomerCode = null;
    mockInsertCustomer.mockClear();
    mockAuditLog.mockClear();
    mockInvalidateCacheNamespace.mockClear();
    mockInvalidateCascadeCache.mockClear();
  });

  const validPayload = {
    name: "pt pembangunan berkah indonesia",
    inisial: "pbi",
    category: "Perusahaan",
  };

  it("throws ConflictError if customer name already exists", async () => {
    mockCustomerExistsByName = true;
    expect(
      customersCreateService({
        payload: validPayload,
        actorId: "admin-uuid",
        ipAddress: "127.0.0.1",
      }),
    ).rejects.toThrow();
  });

  it("throws ConflictError if customer initial already exists", async () => {
    mockCustomerExistsByInisial = true;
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
    expect(result.name).toBe("PT PEMBANGUNAN BERKAH INDONESIA");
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
    expect(auditArgs.afterState?.name).toBe("PT PEMBANGUNAN BERKAH INDONESIA");

    expect(mockInvalidateCascadeCache).toHaveBeenCalledWith("customers");
  });

  it("starts at CUST0001 if no prior customer codes exist", async () => {
    mockLastCustomerCode = null;

    const result = await customersCreateService({
      payload: validPayload,
      actorId: "admin-uuid",
      ipAddress: "127.0.0.1",
    });

    expect(result.code).toBe("CUST0001");
    expect(mockInvalidateCascadeCache).toHaveBeenCalledWith("customers");
  });

  it("getNextCustomerCode constructs regex query to filter out soft-deleted/suffixed codes", async () => {
    mockLastCustomerCode = "CUST0009";
    mockCapturedWhereCond = null;
    const code = await getNextCustomerCode();
    expect(code).toBe("CUST0010");
    expect(mockCapturedWhereCond).toBeDefined();
    // Check that it contains the regex pattern
    const sqlChunks = (mockCapturedWhereCond as { queryChunks?: unknown[] })?.queryChunks || [];
    const sqlString = sqlChunks
      .map((c) => (typeof c === "string" ? c : (c as { value?: string })?.value || ""))
      .join("");
    expect(sqlString).toContain("~ '^CUST[0-9]{4}$'");
  });
});
