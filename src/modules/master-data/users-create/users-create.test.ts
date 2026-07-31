import { describe, it, expect, beforeEach, mock } from "bun:test";

let mockUserExists = false;
const mockInsertUser = mock(
  (vals: {
    name: string;
    username: string;
    passwordHash: string;
    role: "fieldman_1" | "fieldman_2" | "super_admin";
  }) =>
    Promise.resolve([
      {
        id: "new-user-uuid",
        name: vals.name,
        username: vals.username,
        passwordHash: vals.passwordHash,
        role: vals.role,
        isActive: true,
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
      where: () => ({
        limit: (_n: number) => {
          return Promise.resolve(mockUserExists ? [{ id: "existing-id" }] : []);
        },
      }),
    }),
  }),
  insert: () => ({
    values: (vals: {
      name: string;
      username: string;
      passwordHash: string;
      role: "fieldman_1" | "fieldman_2" | "super_admin";
    }) => ({
      returning: () => mockInsertUser(vals),
    }),
  }),
};

mock.module("@/db/client", () => ({
  db: mockDb,
}));

import { usersCreateRequestSchema } from "./users-create.schema";
const { usersCreateService } = await import("./users-create.service");

describe("usersCreateService", () => {
  beforeEach(() => {
    mockUserExists = false;
    mockInsertUser.mockClear();
    mockAuditLog.mockClear();
  });

  const validPayload = {
    name: "New Fieldman",
    username: "fieldman12",
    password: "Password123!",
    role: "fieldman_1" as const,
  };

  it("throws ConflictError if username is already taken", async () => {
    mockUserExists = true;
    expect(
      usersCreateService({
        payload: validPayload,
        actorId: "admin-uuid",
        ipAddress: "127.0.0.1",
      }),
    ).rejects.toThrow();
  });

  it("hashes password and successfully creates user with audit log", async () => {
    const result = await usersCreateService({
      payload: validPayload,
      actorId: "admin-uuid",
      ipAddress: "127.0.0.1",
    });

    expect(result.name).toBe("New Fieldman");
    expect(result.username).toBe("fieldman12");
    expect(result.is_active).toBe(true);

    const insertedVals = (mockInsertUser.mock.calls[0] as [{ passwordHash: string }])[0];
    expect(insertedVals.passwordHash).not.toBe("Password123!");
    expect(await Bun.password.verify("Password123!", insertedVals.passwordHash)).toBe(true);

    // Verify audit log
    expect(mockAuditLog.mock.calls).toHaveLength(1);
    const auditArgs = (
      mockAuditLog.mock.calls[0] as unknown as [
        unknown,
        {
          action: string;
          entityType: string;
          beforeState: unknown;
          afterState: { username: string; passwordHash?: string };
        },
      ]
    )[1];
    expect(auditArgs.action).toBe("create");
    expect(auditArgs.entityType).toBe("user");
    expect(auditArgs.beforeState).toBeNull();
    expect(auditArgs.afterState?.username).toBe("fieldman12");
    expect(auditArgs.afterState?.passwordHash).toBeUndefined(); // Sensitive data excluded!
  });

  it("throws ConflictError if username is already taken (case-insensitive check)", async () => {
    mockUserExists = true;
    expect(
      usersCreateService({
        payload: {
          ...validPayload,
          username: "FIELDMAN12", // Different casing
        },
        actorId: "admin-uuid",
        ipAddress: "127.0.0.1",
      }),
    ).rejects.toThrow();
  });

  it("fails schema validation if username contains spaces", () => {
    const payloadWithSpace = {
      ...validPayload,
      username: "fieldman 12", // Contains space
    };
    const parsed = usersCreateRequestSchema.safeParse(payloadWithSpace);
    expect(parsed.success).toBe(false);
    if (!parsed.success) {
      expect(parsed.error.issues[0]?.message).toBe("Username tidak boleh mengandung spasi");
    }
  });
});
