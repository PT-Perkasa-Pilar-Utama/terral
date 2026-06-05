import { describe, it, expect, beforeEach, mock } from "bun:test";
import { NotFoundError, InvalidTransitionError } from "@/lib/errors";

// 1. Mock audit service
export const mockAuditLog = mock((_tx: unknown, _payload: unknown) => Promise.resolve());
mock.module("@/modules/audit/audit.service", () => ({
  auditService: { log: mockAuditLog },
}));

// 2. Mock cache invalidation
export const mockInvalidateCacheNamespace = mock((_pattern: string) => Promise.resolve());
mock.module("@/lib/cache", () => ({
  getCached: mock(() => Promise.resolve(null)),
  setCached: mock(() => Promise.resolve()),
  invalidateCacheNamespace: mockInvalidateCacheNamespace,
}));

// 3. Setup mock state variables
let mockWorkOrder: { id: string; status: string; submittedAt: Date | null } | null = null;
let updateCalled = false;

// 4. Mock db client
mock.module("@/db/client", () => {
  const selectMock = (_fields: unknown) => {
    return {
      from: (_table: unknown) => {
        return {
          where: (_condition: unknown) => {
            return {
              limit: async (_n: number) => {
                if (!mockWorkOrder) return [];
                return [mockWorkOrder];
              },
            };
          },
        };
      },
    };
  };

  const updateMock = (_table: unknown) => {
    return {
      set: (data: Record<string, unknown>) => {
        return {
          where: (_condition: unknown) => {
            return {
              returning: async (_fields?: unknown) => {
                updateCalled = true;
                if (mockWorkOrder) {
                  mockWorkOrder.status = data.status as string;
                  mockWorkOrder.submittedAt = data.submittedAt as Date;
                }
                return [mockWorkOrder];
              },
            };
          },
        };
      },
    };
  };

  const dbMock = {
    select: selectMock,
    update: updateMock,
    transaction: async <T>(cb: (tx: unknown) => Promise<T>): Promise<T> => {
      const txMock = {
        select: selectMock,
        update: updateMock,
      };
      return cb(txMock);
    },
  };

  return {
    db: dbMock,
  };
});

// Import service after mock definitions
const { submitService } = await import("./submit.service");

describe("submitService", () => {
  beforeEach(() => {
    mockWorkOrder = null;
    updateCalled = false;
    mockAuditLog.mockClear();
    mockInvalidateCacheNamespace.mockClear();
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
    expect(mockAuditLog).toHaveBeenCalled();
    const calls = mockAuditLog.mock.calls;
    expect(calls.length).toBe(1);
    const call = calls[0];
    if (!call) {
      throw new Error("Audit log was not called");
    }
    const auditPayload = call[1] as Record<string, unknown>;
    expect(auditPayload.userId).toBe("actor-uuid");
    expect(auditPayload.module).toBe("work_orders");
    expect(auditPayload.entityType).toBe("work_order");
    expect(auditPayload.entityId).toBe("wo-uuid");
    expect(auditPayload.action).toBe("submit");
    expect(auditPayload.beforeState).toEqual({ id: "wo-uuid", status: "ongoing" });
    expect(auditPayload.afterState).toEqual({ id: "wo-uuid", status: "ready_to_process" });
    expect(auditPayload.ipAddress).toBe("192.168.1.100");

    // Verify cache invalidation for driver and vehicle namespaces
    expect(mockInvalidateCacheNamespace).toHaveBeenCalledWith("mdcache:drivers:*");
    expect(mockInvalidateCacheNamespace).toHaveBeenCalledWith("mdcache:vehicles:*");
  });
});
