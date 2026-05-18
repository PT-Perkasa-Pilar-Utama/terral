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
  insertCalls: Array<{
    values: { counterDate: string; nextNumber: number };
    onConflict: unknown;
  }>;
  returningSeq: number;
} & WorkOrderNumberDb;

function fakeDb(returningSeq = 1): DbDouble {
  const state: DbDouble = {
    insertCalls: [],
    returningSeq,
    insert: (_table: typeof workOrderDailyCounters) => {
      return {
        values: (values: { counterDate: string; nextNumber: number }) => ({
          onConflictDoUpdate: (onConflict: {
            target: typeof workOrderDailyCounters.counterDate;
            set: { nextNumber: ReturnType<typeof sql> };
          }) => {
            state.insertCalls.push({ values, onConflict });
            const mockPromise = Promise.resolve();
            return Object.assign(mockPromise, {
              returning: async () => [{ nextNumber: state.returningSeq + 1 }],
            });
          },
        }),
      };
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
});

describe("allocateWorkOrderNumber (Postgres fallback)", () => {
  it("falls back to Postgres when Redis INCR throws", async () => {
    const redis = fakeRedis();
    redis.incr.mockImplementation(async () => {
      throw new Error("redis down");
    });
    const db = fakeDb(42); // postgres returning nextNumber = 43, so allocated = 42
    const at = new Date("2026-01-10T08:00:00Z");
    const number = await allocateWorkOrderNumber(db, redis, at);
    expect(number).toBe("260110-0042");
    expect(db.insertCalls.length).toBeGreaterThan(0);
  });
});
