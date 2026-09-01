import { describe, it, expect, beforeEach, mock } from "bun:test";
import { NotFoundError, InvalidTransitionError } from "@/lib/errors";

// 1. Mock cache invalidation
export const mockInvalidateCacheNamespace = mock((_pattern: string) => Promise.resolve());
mock.module("@/lib/cache", () => ({
  getCached: mock(() => Promise.resolve(null)),
  setCached: mock(() => Promise.resolve()),
  invalidateCacheNamespace: mockInvalidateCacheNamespace,
  invalidateCascadeCache: mock(() => Promise.resolve()),
}));

// 2. Setup mock state variables
let mockWorkOrder: {
  id: string;
  status: string;
  submittedAt: Date | null;
} | null = null;
let updateCalled = false;

// 3. Mock db client
mock.module("@/db/client", () => {
  const selectMock = mock((_fields: unknown) => {
    return {
      from: mock((_table: unknown) => {
        return {
          where: mock((_condition: unknown) => {
            return {
              limit: mock(async (_n: number) => {
                if (!mockWorkOrder) return [];
                return [mockWorkOrder];
              }),
            };
          }),
        };
      }),
    };
  });

  const updateMock = mock((_table: unknown) => {
    return {
      set: mock((data: Record<string, unknown>) => {
        return {
          where: mock((_condition: unknown) => {
            return {
              returning: mock(async (_fields?: unknown) => {
                updateCalled = true;
                if (mockWorkOrder) {
                  mockWorkOrder.status = data.status as string;
                  mockWorkOrder.submittedAt = data.submittedAt as Date;
                }
                return [mockWorkOrder];
              }),
            };
          }),
        };
      }),
    };
  });

  const insertMock = mock((_table: unknown) => {
    return {
      values: mock(async (_val: unknown) => {
        const promise = Promise.resolve({});
        return Object.assign(promise, {
          returning: mock(async () => Promise.resolve([])),
        });
      }),
    };
  });

  const dbMock = {
    select: selectMock,
    update: updateMock,
    insert: insertMock,
    transaction: mock(async <T>(cb: (tx: unknown) => Promise<T>): Promise<T> => {
      const txMock = {
        select: selectMock,
        update: updateMock,
        insert: insertMock,
      };
      return cb(txMock);
    }),
  };

  return {
    db: dbMock,
  };
});

// 4. Mock audit service (spy on log, asserted directly)
const mockAuditLog = mock(async (_tx: unknown, _input: unknown) => {});
mock.module("@/modules/audit/audit.service", () => ({
  auditService: { log: mockAuditLog },
}));

// Import service after mock definitions
const { submitService } = await import("./submit.service");

describe("submitService", () => {
  beforeEach(() => {
    mockWorkOrder = null;
    updateCalled = false;
    mockInvalidateCacheNamespace.mockClear();
    mockAuditLog.mockClear();
  });

  it("throws NotFoundError when the work order does not exist", async () => {
    mockWorkOrder = null;

    await expect(
      submitService({
        workOrderId: "00000000-0000-0000-0000-000000000000",
        actorId: "actor-uuid",
        ipAddress: "127.0.0.1",
      }),
    ).rejects.toThrow(new NotFoundError("SPK tidak ditemukan"));

    expect(updateCalled).toBe(false);
    expect(mockAuditLog).not.toHaveBeenCalled();
  });

  it("throws InvalidTransitionError when the work order is not in ongoing status", async () => {
    mockWorkOrder = {
      id: "wo-uuid",
      status: "ready_to_process",
      submittedAt: null,
    };

    await expect(
      submitService({
        workOrderId: "wo-uuid",
        actorId: "actor-uuid",
        ipAddress: "127.0.0.1",
      }),
    ).rejects.toThrow(new InvalidTransitionError("Transisi status tidak diizinkan"));

    expect(updateCalled).toBe(false);
    expect(mockAuditLog).not.toHaveBeenCalled();
  });

  it("successfully transitions work order from ongoing to ready_to_process and logs audit trail", async () => {
    mockWorkOrder = {
      id: "wo-uuid",
      status: "ongoing",
      submittedAt: null,
    };

    const result = await submitService({
      workOrderId: "wo-uuid",
      actorId: "actor-uuid",
      ipAddress: "192.168.1.100",
    });

    expect(result.id).toBe("wo-uuid");
    expect(result.status).toBe("ready_to_process");
    expect(result.submitted_at).not.toBeNull();
    expect(updateCalled).toBe(true);
    expect(mockWorkOrder.status).toBe("ready_to_process");
    expect(mockWorkOrder.submittedAt).toBeInstanceOf(Date);

    // Verify audit log parameters
    expect(mockAuditLog).toHaveBeenCalledTimes(1);
    const auditPayload = mockAuditLog.mock.calls[0]![1] as Record<string, unknown>;
    expect(auditPayload.userId).toBe("actor-uuid");
    expect(auditPayload.module).toBe("work_orders");
    expect(auditPayload.action).toBe("submit");
    expect(auditPayload.beforeState).toEqual({ id: "wo-uuid", status: "ongoing" });
    expect(auditPayload.afterState).toEqual({ id: "wo-uuid", status: "ready_to_process" });
    expect(auditPayload.ipAddress).toBe("192.168.1.100");

    // Verify cache invalidation for driver and vehicle namespaces
    expect(mockInvalidateCacheNamespace).toHaveBeenCalledWith("mdcache:drivers:*");
    expect(mockInvalidateCacheNamespace).toHaveBeenCalledWith("mdcache:vehicles:*");
  });
});
