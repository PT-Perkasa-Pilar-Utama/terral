import { describe, it, expect, beforeEach, mock } from "bun:test";
import { categories } from "@/db/schema";
import { ConflictError, ValidationError } from "@/lib/errors";
import { hasColumnInChunks } from "@/test-utils/drizzle-condition";

let mockCustomerExistsByCode = false;
let mockCustomerExistsByName = false;
let mockCustomerExistsByInisial = false;
let mockLastCustomerCode: string | null = null;
let mockInsertError: unknown = null;

const mockInsertCustomer = mock(
  (vals: { code: string; name: string; inisial: string; category: string }) => {
    if (mockInsertError) {
      return Promise.reject(mockInsertError);
    }
    return Promise.resolve([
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
    ]);
  },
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
              // Direct where().limit(): category resolver (categories) or duplicate check (customers)
              if (table === categories) {
                return Promise.resolve([
                  { id: "cat-uuid", type: "customer", name: "Perusahaan", isActive: true },
                ]);
              }
              if (hasColumnInChunks(mockCapturedWhereCond, "code")) {
                return Promise.resolve(
                  mockCustomerExistsByCode ? [{ id: "existing-code-id" }] : [],
                );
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
    mockCustomerExistsByCode = false;
    mockCustomerExistsByName = false;
    mockCustomerExistsByInisial = false;
    mockLastCustomerCode = null;
    mockInsertError = null;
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
    await expect(
      customersCreateService({
        payload: validPayload,
        actorId: "admin-uuid",
        ipAddress: "127.0.0.1",
      }),
    ).rejects.toThrow(ConflictError);
  });

  it("throws ConflictError if customer initial already exists", async () => {
    mockCustomerExistsByInisial = true;
    await expect(
      customersCreateService({
        payload: validPayload,
        actorId: "admin-uuid",
        ipAddress: "127.0.0.1",
      }),
    ).rejects.toThrow(ConflictError);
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
    const firstCall = mockInsertCustomer.mock.calls[0];
    expect(firstCall?.[0]?.code).toBe("CUST0043");

    expect(mockAuditLog.mock.calls).toHaveLength(1);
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

  it("allows manual gap-filling code strictly below nextNumber", async () => {
    mockLastCustomerCode = "CUST0005";

    const result = await customersCreateService({
      payload: { ...validPayload, code: "CUST0002" },
      actorId: "admin-uuid",
      ipAddress: "127.0.0.1",
    });

    expect(result.code).toBe("CUST0002");
    expect(mockInsertCustomer.mock.calls[0]?.[0]?.code).toBe("CUST0002");
  });

  it("rejects manual code <= 0 (CUST0000) with ValidationError", async () => {
    mockLastCustomerCode = "CUST0005";

    await expect(
      customersCreateService({
        payload: { ...validPayload, code: "CUST0000" },
        actorId: "admin-uuid",
        ipAddress: "127.0.0.1",
      }),
    ).rejects.toThrow(ValidationError);
  });

  it("rejects manual code >= nextNumber with ValidationError", async () => {
    mockLastCustomerCode = "CUST0005";

    await expect(
      customersCreateService({
        payload: { ...validPayload, code: "CUST0006" },
        actorId: "admin-uuid",
        ipAddress: "127.0.0.1",
      }),
    ).rejects.toThrow(ValidationError);
  });

  it("throws ConflictError if manual gap-filling code is already used by active customer", async () => {
    mockLastCustomerCode = "CUST0005";
    mockCustomerExistsByCode = true;

    await expect(
      customersCreateService({
        payload: { ...validPayload, code: "CUST0002" },
        actorId: "admin-uuid",
        ipAddress: "127.0.0.1",
      }),
    ).rejects.toThrow(ConflictError);
  });

  it("maps concurrent ux_customers_code unique constraint violation to ConflictError", async () => {
    mockLastCustomerCode = "CUST0005";
    mockInsertError = Object.assign(new Error("Failed query"), {
      cause: Object.assign(new Error("duplicate key"), {
        code: "ERR_POSTGRES_SERVER_ERROR",
        errno: "23505",
        constraint: "ux_customers_code",
      }),
    });

    await expect(
      customersCreateService({
        payload: { ...validPayload, code: "CUST0002" },
        actorId: "admin-uuid",
        ipAddress: "127.0.0.1",
      }),
    ).rejects.toThrow(ConflictError);
  });

  it("getNextCustomerCode constructs regex query to filter out soft-deleted/suffixed codes", async () => {
    mockLastCustomerCode = "CUST0009";
    mockCapturedWhereCond = null;
    const code = await getNextCustomerCode();
    expect(code).toBe("CUST0010");
    expect(mockCapturedWhereCond).toBeDefined();
    const hasChunks =
      mockCapturedWhereCond !== null &&
      typeof mockCapturedWhereCond === "object" &&
      "queryChunks" in mockCapturedWhereCond &&
      Array.isArray(mockCapturedWhereCond.queryChunks);
    expect(hasChunks).toBe(true);
    if (
      mockCapturedWhereCond !== null &&
      typeof mockCapturedWhereCond === "object" &&
      "queryChunks" in mockCapturedWhereCond &&
      Array.isArray(mockCapturedWhereCond.queryChunks)
    ) {
      const sqlString = mockCapturedWhereCond.queryChunks
        .map((c) => {
          if (typeof c === "string") return c;
          if (c !== null && typeof c === "object" && "value" in c) {
            if (Array.isArray(c.value)) return c.value.join("");
            if (typeof c.value === "string") return c.value;
          }
          return "";
        })
        .join("");
      expect(sqlString).toContain("~ '^CUST[0-9]{4}$'");
    }
  });
});
