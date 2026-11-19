import { describe, it, expect, beforeEach, mock } from "bun:test";
import { redisMock, resetRedisMock } from "@/test-utils/redis-mock";

let mockUserExists = false;
let mockRedisJtis: string[] = [];
let mockBlacklistedJtis: Record<string, string> = {};

const mockUpdateUser = mock((id: string, _patch: unknown) =>
  Promise.resolve([
    {
      id,
      name: "Andi Hidayat",
      username: "Andi12",
      role: "fieldman_1",
      isActive: false,
      createdAt: new Date(),
      updatedAt: new Date(),
    },
  ]),
);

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
              name: "Andi Hidayat",
              username: "Andi12",
              role: "fieldman_1",
              isActive: true,
              createdAt: new Date(),
              updatedAt: new Date(),
            },
          ]);
        },
      }),
    }),
  }),
  update: (_table: unknown) => ({
    set: (patch: unknown) => ({
      where: () => ({
        returning: () => mockUpdateUser("target-user-uuid", patch),
      }),
    }),
  }),
};

mock.module("@/db/client", () => ({
  db: mockDb,
}));

const { usersDeleteService } = await import("./users-delete.service");

describe("usersDeleteService", () => {
  beforeEach(() => {
    mockUserExists = true;
    mockRedisJtis = ["token-jti-1", "token-jti-2"];
    mockBlacklistedJtis = {};
    mockUpdateUser.mockClear();
    mockAuditLog.mockClear();
    resetRedisMock();
    applyRedisMocks();
  });

  it("throws NotFoundError if user does not exist", async () => {
    mockUserExists = false;
    expect(
      usersDeleteService({
        id: "target-user-uuid",
        actorId: "admin-uuid",
        ipAddress: "127.0.0.1",
      }),
    ).rejects.toThrow();
  });

  it("soft-deletes user and blacklists all active sessions in Redis", async () => {
    const result = await usersDeleteService({
      id: "target-user-uuid",
      actorId: "admin-uuid",
      ipAddress: "127.0.0.1",
    });

    expect(result.is_active).toBe(false);
    expect(mockUpdateUser.mock.calls).toHaveLength(1);
    expect(
      (mockUpdateUser.mock.calls[0] as [string, { isActive: boolean; username: string }])[1]
        .isActive,
    ).toBe(false);
    expect(
      (mockUpdateUser.mock.calls[0] as [string, { isActive: boolean; username: string }])[1]
        .username,
    ).toContain("Andi12_deleted_");

    // Verify Redis blacklist operations
    expect(mockRedis.smembers.mock.calls).toHaveLength(1);
    expect((mockRedis.smembers.mock.calls[0] as unknown[])[0]).toBe(
      "auth:user:target-user-uuid:jtis",
    );
    expect(mockRedis.set.mock.calls).toHaveLength(2);
    expect(mockBlacklistedJtis["auth:blacklist:token-jti-1"]).toBe("1");
    expect(mockBlacklistedJtis["auth:blacklist:token-jti-2"]).toBe("1");
    expect(mockRedis.del.mock.calls).toHaveLength(1);

    // Verify audit logs (two audit logs logged: delete & force_logout)
    expect(mockAuditLog.mock.calls).toHaveLength(2);
    const deleteAuditArgs = (mockAuditLog.mock.calls[0] as unknown[])[1] as {
      action: string;
      beforeState: unknown;
      afterState: unknown;
    };
    expect(deleteAuditArgs.action).toBe("delete");
    expect(deleteAuditArgs.beforeState).toEqual({ id: "target-user-uuid", is_active: true });
    expect(deleteAuditArgs.afterState).toBeNull();

    const logoutAuditArgs = (mockAuditLog.mock.calls[1] as unknown[])[1] as {
      action: string;
      beforeState: unknown;
      afterState: unknown;
    };
    expect(logoutAuditArgs.action).toBe("force_logout");
    expect(logoutAuditArgs.beforeState).toEqual({
      user_id: "target-user-uuid",
      invalidated_tokens: 2,
    });
    expect(logoutAuditArgs.afterState).toBeNull();
  });
});
