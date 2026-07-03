import { describe, it, expect, beforeEach, mock } from "bun:test";

let mockUserExists = false;
let mockUserConflict = false;

const mockUpdateUser = mock((id: string, patch: Record<string, unknown>) =>
  Promise.resolve([
    {
      id,
      name: (patch.name as string) ?? "Super Admin 2",
      username: (patch.username as string) ?? "Admin2",
      role: (patch.role as string) ?? "fieldman_2",
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    },
  ]),
);

const mockAuditLog = mock(() => Promise.resolve());
mock.module("@/modules/audit/audit.service", () => ({
  auditService: { log: mockAuditLog },
}));

const mockDb = {
  transaction: (callback: (tx: unknown) => Promise<unknown>) => callback(mockDb),
  select: () => ({
    from: () => ({
      where: (_cond: unknown) => ({
        limit: (_n: number) => {
          // If checking user exists by ID
          if (!mockUserExists) {
            return Promise.resolve([]);
          }
          // If checking username conflict
          if (mockUserConflict) {
            return Promise.resolve([{ id: "other-user-uuid" }]);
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
  update: (_table: unknown) => ({
    set: (patch: Record<string, unknown>) => ({
      where: () => ({
        returning: () => mockUpdateUser("target-user-uuid", patch),
      }),
    }),
  }),
};

mock.module("@/db/client", () => ({
  db: mockDb,
}));

const mockRedis = {
  smembers: mock(() => Promise.resolve([] as string[])),
  set: mock(() => Promise.resolve()),
  del: mock(() => Promise.resolve()),
};

mock.module("@/lib/redis", () => ({
  redis: mockRedis,
}));

const { usersUpdateService } = await import("./users-update.service");

describe("usersUpdateService", () => {
  beforeEach(() => {
    mockUserExists = true;
    mockUserConflict = false;
    mockUpdateUser.mockClear();
    mockAuditLog.mockClear();
    mockRedis.smembers.mockClear();
    mockRedis.set.mockClear();
    mockRedis.del.mockClear();
  });

  it("throws NotFoundError if user does not exist", async () => {
    mockUserExists = false;
    expect(
      usersUpdateService({
        id: "target-user-uuid",
        payload: { name: "New Name" },
        actorId: "admin-uuid",
        ipAddress: "127.0.0.1",
      }),
    ).rejects.toThrow();
  });

  it("throws ConflictError if username is already taken by another user", async () => {
    mockUserConflict = true;
    expect(
      usersUpdateService({
        id: "target-user-uuid",
        payload: { username: "taken_username" },
        actorId: "admin-uuid",
        ipAddress: "127.0.0.1",
      }),
    ).rejects.toThrow();
  });

  it("successfully updates user fields and hashes password without auditing sensitive info", async () => {
    const result = await usersUpdateService({
      id: "target-user-uuid",
      payload: {
        name: "Updated Name",
        password: "NewPassword123!",
      },
      actorId: "admin-uuid",
      ipAddress: "127.0.0.1",
    });

    expect(result.name).toBe("Updated Name");
    expect(mockUpdateUser.mock.calls).toHaveLength(1);
    const updatedPatch = (mockUpdateUser.mock.calls[0] as [string, { passwordHash?: string }])[1];
    expect(updatedPatch.passwordHash).not.toBeUndefined();
    expect(await Bun.password.verify("NewPassword123!", updatedPatch.passwordHash ?? "")).toBe(
      true,
    );

    // Verify audit log
    expect(mockAuditLog.mock.calls).toHaveLength(1);
    const auditArgs = (
      mockAuditLog.mock.calls[0] as unknown as [
        unknown,
        {
          action: string;
          beforeState: { id: string; name?: string; passwordHash?: string };
          afterState: {
            id: string;
            name?: string;
            passwordHash?: string;
            password_changed?: boolean;
          };
        },
      ]
    )[1];
    expect(auditArgs.action).toBe("update");
    expect(auditArgs.beforeState).toEqual({ id: "target-user-uuid", name: "Super Admin 2" });
    expect(auditArgs.afterState).toEqual({
      id: "target-user-uuid",
      name: "Updated Name",
      password_changed: true,
    });
    // password and passwordHash are excluded
    expect(auditArgs.beforeState?.passwordHash).toBeUndefined();
    expect(auditArgs.afterState?.passwordHash).toBeUndefined();
  });

  it("blacklists active sessions in Redis when password is changed", async () => {
    mockRedis.smembers.mockResolvedValueOnce(["token-jti-1", "token-jti-2"]);
    mockRedis.set.mockClear();
    mockRedis.del.mockClear();

    await usersUpdateService({
      id: "target-user-uuid",
      payload: {
        password: "NewPassword123!",
      },
      actorId: "admin-uuid",
      ipAddress: "127.0.0.1",
    });

    expect(mockRedis.smembers).toHaveBeenCalledWith("auth:user:target-user-uuid:jtis");
    expect(mockRedis.set).toHaveBeenCalledTimes(2);
    expect(mockRedis.set.mock.calls[0] as unknown[]).toEqual([
      "auth:blacklist:token-jti-1",
      "1",
      "EX",
      7 * 24 * 3600,
    ]);
    expect(mockRedis.set.mock.calls[1] as unknown[]).toEqual([
      "auth:blacklist:token-jti-2",
      "1",
      "EX",
      7 * 24 * 3600,
    ]);
    expect(mockRedis.del).toHaveBeenCalledWith("auth:user:target-user-uuid:jtis");
  });

  it("allows updating username casing (self casing change) without conflict", async () => {
    mockUserConflict = false; // Mock findUserByUsername returns the same user (target-user-uuid)

    const result = await usersUpdateService({
      id: "target-user-uuid",
      payload: { username: "admin2" }, // Changed casing from Admin2 to admin2
      actorId: "admin-uuid",
      ipAddress: "127.0.0.1",
    });

    expect(result.username).toBe("admin2");
  });

  it("throws ConflictError if updating username to one that conflicts case-insensitively with another user", async () => {
    mockUserConflict = true; // Mock findUserByUsername returns a different user (other-user-uuid)

    expect(
      usersUpdateService({
        id: "target-user-uuid",
        payload: { username: "ADMIN1" },
        actorId: "admin-uuid",
        ipAddress: "127.0.0.1",
      }),
    ).rejects.toThrow();
  });
});
