import { describe, it, expect, mock, beforeEach, afterAll } from "bun:test";
import type { WorkOrderNumberDb, WorkOrderNumberRedis } from "@/lib/work-order-number";
import type { workOrderDailyCounters } from "@/db/schema";
import type { sql } from "drizzle-orm";

const originalEnv = { ...Bun.env };

Bun.env.APP_ENV = "dev";
Bun.env.DATABASE_URL = "postgres://test:test@localhost:5432/test";
Bun.env.REDIS_URL = "redis://localhost:6379/0";
Bun.env.JWT_PRIVATE_KEY = "x";
Bun.env.JWT_PUBLIC_KEY = "x";
Bun.env.JWT_ACCESS_EXPIRY = "60m";
Bun.env.JWT_REFRESH_EXPIRY = "7d";
Bun.env.QR_HMAC_SECRET = "x".repeat(32);
Bun.env.S3_BUCKET = "terral-test";
Bun.env.S3_BUCKET_PREFIX = "dev/";
Bun.env.S3_REGION = "ap-southeast-1";
Bun.env.S3_ACCESS_KEY = "AKIAxxxxx";
Bun.env.S3_SECRET_KEY = "secret";

const { allocateWorkOrderNumber, formatWorkOrderNumber, yyMMddJakarta } =
  await import("@/lib/work-order-number");

afterAll(() => {
  for (const key of Object.keys(Bun.env)) {
    if (!(key in originalEnv)) delete Bun.env[key];
  }
});

type RedisDouble = {
  incr: ReturnType<typeof mock>;
  expire: ReturnType<typeof mock>;
} & WorkOrderNumberRedis;

function fakeRedis(): RedisDouble {
  return {
    incr: mock(async () => 1),
    expire: mock(async () => 1),
  };
}

type DbDouble = {
  selectCalls: Array<{
    fields: unknown;
    forLock: string;
  }>;
  insertCalls: Array<{
    values: { counterDate: string; nextNumber: number };
    onConflict: unknown;
    type: "onConflictDoUpdate" | "onConflictDoNothing";
  }>;
  nextNumberVal: number | null;
} & WorkOrderNumberDb;

function fakeDb(nextNumberVal: number | null = null): DbDouble {
  const state: DbDouble = {
    selectCalls: [],
    insertCalls: [],
    nextNumberVal,
    select: (fields) => ({
      from: (_table) => ({
        where: (_clause) => ({
          for: async (lockMode: "update") => {
            state.selectCalls.push({ fields, forLock: lockMode });
            return state.nextNumberVal !== null ? [{ nextNumber: state.nextNumberVal }] : [];
          },
        }),
      }),
    }),
    insert: (_table) => {
      return {
        values: (values: { counterDate: string; nextNumber: number }) => ({
          onConflictDoUpdate: async (onConflict: {
            target: typeof workOrderDailyCounters.counterDate;
            set: { nextNumber: ReturnType<typeof sql> | number };
          }) => {
            state.insertCalls.push({ values, onConflict, type: "onConflictDoUpdate" });
            return {};
          },
          onConflictDoNothing: async (onConflict?: {
            target: typeof workOrderDailyCounters.counterDate;
          }) => {
            state.insertCalls.push({ values, onConflict, type: "onConflictDoNothing" });
            if (state.nextNumberVal === null) {
              state.nextNumberVal = 1;
            }
            return {};
          },
        }),
      };
    },
    transaction: async <T>(fn: (tx: WorkOrderNumberDb) => Promise<T>): Promise<T> => {
      return await fn(state);
    },
  };
  return state;
}

describe("formatWorkOrderNumber", () => {
  it("pads the sequence to four digits", () => {
    expect(formatWorkOrderNumber("260110", 1)).toBe("260110-0001");
    expect(formatWorkOrderNumber("260110", 17)).toBe("260110-0017");
    expect(formatWorkOrderNumber("260110", 9999)).toBe("260110-9999");
  });
});

describe("yyMMddJakarta", () => {
  it("emits a six-digit YYMMDD in Asia/Jakarta", () => {
    // 2026-01-10 08:00 UTC == 2026-01-10 15:00 WIB. Should still be "260110".
    const at = new Date("2026-01-10T08:00:00Z");
    expect(yyMMddJakarta(at)).toBe("260110");
  });

  it("handles UTC dates that fall on the previous day in Jakarta", () => {
    // 2026-01-10 22:00 UTC == 2026-01-11 05:00 WIB. Should be "260111".
    const at = new Date("2026-01-10T22:00:00Z");
    expect(yyMMddJakarta(at)).toBe("260111");
  });
});

describe("allocateWorkOrderNumber (Redis happy path)", () => {
  let redis: RedisDouble;
  let db: DbDouble;

  beforeEach(() => {
    redis = fakeRedis();
    db = fakeDb();
  });

  it("uses Redis INCR and pads the sequence", async () => {
    redis.incr.mockImplementation(async () => 17);
    const at = new Date("2026-01-10T08:00:00Z");
    const number = await allocateWorkOrderNumber(db, redis, at);
    expect(number).toBe("260110-0017");
    expect(redis.incr).toHaveBeenCalledWith("work-order:counter:260110");
    expect(redis.expire).toHaveBeenCalled();
  });

  it("reports sync failures via logger.warn on Redis happy path rather than swallowing silently", async () => {
    redis.incr.mockImplementation(async () => 17);
    const mockError = new Error("db sync failure");
    db.insert = () => {
      throw mockError;
    };

    const warnMock = mock(() => {});
    mock.module("@/lib/logger", () => ({
      logger: { warn: warnMock, info: mock(() => {}), error: mock(() => {}) },
      requestLogger: mock(() => ({
        warn: mock(() => {}),
        info: mock(() => {}),
        error: mock(() => {}),
      })),
    }));

    const at = new Date("2026-01-10T08:00:00Z");
    const number = await allocateWorkOrderNumber(db, redis, at);
    expect(number).toBe("260110-0017");
    expect(warnMock).toHaveBeenCalled();
    const firstCall = warnMock.mock.calls[0] as unknown as [{ err: unknown }];
    expect(firstCall[0].err).toBe(mockError);
  });
});

describe("allocateWorkOrderNumber (Postgres fallback)", () => {
  it("falls back to Postgres when Redis INCR throws, performing atomic insert on conflict nothing, select for update and update", async () => {
    const redis = fakeRedis();
    redis.incr.mockImplementation(async () => {
      throw new Error("redis down");
    });
    const db = fakeDb(42); // SELECT FOR UPDATE returns 42, so sequence allocated = 42
    const at = new Date("2026-01-10T08:00:00Z");
    const number = await allocateWorkOrderNumber(db, redis, at);
    expect(number).toBe("260110-0042");

    // Assert the atomic locking path was followed
    expect(db.selectCalls.length).toBe(1);
    const firstSelect = db.selectCalls[0];
    const firstInsert = db.insertCalls[0];
    const secondInsert = db.insertCalls[1];
    if (!firstSelect || !firstInsert || !secondInsert) {
      throw new Error("Missing database calls");
    }
    expect(firstSelect.forLock).toBe("update");

    expect(db.insertCalls.length).toBe(2);

    // First insert is atomic setup: nextNumber 1, onConflictDoNothing
    expect(firstInsert.type).toBe("onConflictDoNothing");
    expect(firstInsert.values.nextNumber).toBe(1);

    // Second insert is increment update: nextNumber 43 (42 + 1)
    expect(secondInsert.type).toBe("onConflictDoUpdate");
    expect(secondInsert.values.nextNumber).toBe(43);
  });

  it("handles the case where no daily counter row exists yet, defaulting sequence to 1 after atomic setup", async () => {
    const redis = fakeRedis();
    redis.incr.mockImplementation(async () => {
      throw new Error("redis down");
    });
    const db = fakeDb(null); // SELECT FOR UPDATE initially returns no row, setup defaults nextNumber to 1
    const at = new Date("2026-01-10T08:00:00Z");
    const number = await allocateWorkOrderNumber(db, redis, at);
    expect(number).toBe("260110-0001");

    expect(db.selectCalls.length).toBe(1);
    const firstSelect = db.selectCalls[0];
    const firstInsert = db.insertCalls[0];
    const secondInsert = db.insertCalls[1];
    if (!firstSelect || !firstInsert || !secondInsert) {
      throw new Error("Missing database calls");
    }
    expect(firstSelect.forLock).toBe("update");

    expect(db.insertCalls.length).toBe(2);

    // First insert atomic setup
    expect(firstInsert.type).toBe("onConflictDoNothing");
    expect(firstInsert.values.nextNumber).toBe(1);

    // Second insert updates increment to 2 (1 + 1)
    expect(secondInsert.type).toBe("onConflictDoUpdate");
    expect(secondInsert.values.nextNumber).toBe(2);
  });
});
