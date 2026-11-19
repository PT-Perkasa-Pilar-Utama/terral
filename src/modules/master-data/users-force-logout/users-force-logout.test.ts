import { describe, it, expect, beforeEach, mock } from "bun:test";
import { redisMock, resetRedisMock } from "@/test-utils/redis-mock";

let mockUserExists = false;
let mockRedisJtis: string[] = [];
let mockBlacklistedJtis: Record<string, string> = {};

const mockAuditLog = mock(() => Promise.resolve());
mock.module("@/modules/audit/audit.service", () => ({
  auditService: { log: mockAuditLog },
}));

const mockRedis = {
  smembers: redisMock.smembers,
  set: redisMock.set,
  del: redisMock.del,
};

function applyRedisMocks(): void {
  mockRedis.smembers.mockImplementation((_key: string) => Promise.resolve(mockRedisJtis));
  mockRedis.set.mockImplementation((key: string, val: string, ..._options: unknown[]) => {
    mockBlacklistedJtis[key] = val;
    return Promise.resolve("OK");
  });
  mockRedis.del.mockImplementation((_key: string) => Promise.resolve(1));
}
applyRedisMocks();

const mockDb = {
  transaction: (callback: (tx: unknown) => Promise<unknown>) => callback(mockDb),
  select: () => ({
    from: () => ({
      where: (_cond: unknown) => ({
        limit: (_n: number) => {
          if (!mockUserExists) {
            return Promise.resolve([]);
          }
          return Promise.resolve([
            {
              id: "target-user-uuid",
              name: "Super Admin 2",
              username: "Admin2",
              role: "super_admin",
              isActive: true,
              createdAt: new Date(),
              updatedAt: new Date(),
            },
          ]);
        },
      }),
    }),
  }),
};

mock.module("@/db/client", () => ({
  db: mockDb,
}));

const { usersForceLogoutService } = await import("./users-force-logout.service");

describe("usersForceLogoutService", () => {
  beforeEach(() => {
    mockUserExists = true;
    mockRedisJtis = ["token-jti-1", "token-jti-2"];
    mockBlacklistedJtis = {};
    mockAuditLog.mockClear();
    resetRedisMock();
    applyRedisMocks();
  });

  it("throws NotFoundError if user does not exist", async () => {
    mockUserExists = false;
    expect(
      usersForceLogoutService({
        id: "target-user-uuid",
        actorId: "admin-uuid",
        ipAddress: "127.0.0.1",
      }),
    ).rejects.toThrow();
  });

  it("successfully blacklists all active sessions in Redis and logs to audit trail", async () => {
    const result = await usersForceLogoutService({
      id: "target-user-uuid",
      actorId: "admin-uuid",
      ipAddress: "127.0.0.1",
    });

    expect(result.user_id).toBe("target-user-uuid");
    expect(result.invalidated_tokens).toBe(2);

    // Verify Redis blacklist operations
    expect(mockRedis.smembers.mock.calls).toHaveLength(1);
    expect((mockRedis.smembers.mock.calls[0] as unknown as [string])[0]).toBe(
      "auth:user:target-user-uuid:jtis",
    );
    expect(mockRedis.set.mock.calls).toHaveLength(2);
    expect(mockBlacklistedJtis["auth:blacklist:token-jti-1"]).toBe("1");
    expect(mockBlacklistedJtis["auth:blacklist:token-jti-2"]).toBe("1");
    expect(mockRedis.del.mock.calls).toHaveLength(1);

    // Verify audit log
    expect(mockAuditLog.mock.calls).toHaveLength(1);
    const auditArgs = (
      mockAuditLog.mock.calls[0] as unknown as [
        unknown,
        {
          action: string;
          beforeState: { user_id: string; invalidated_tokens: number };
          afterState: unknown;
        },
      ]
    )[1];
    expect(auditArgs.action).toBe("force_logout");
    expect(auditArgs.beforeState).toEqual({ user_id: "target-user-uuid", invalidated_tokens: 2 });
    expect(auditArgs.afterState).toBeNull();
  });
});
