// Daily work-order number generator. Format: YYMMDD-XXXX (AC-01.12).
//
// Strategy (docs/technical-specs/05-module-definitions.md §5.10.1):
//   1. Redis `INCR work-order:counter:YYMMDD` is the fast path.
//   2. Postgres `work_order_daily_counters` is the durable fallback used when
//      Redis is unavailable. Allocation in either path is atomic.
//
// The counter resets at 00:00 Asia/Jakarta. We compute the YYMMDD prefix from
// the wall-clock date in that timezone so the format is stable irrespective
// of server locale.

import { sql } from "drizzle-orm";
import { workOrderDailyCounters } from "@/db/schema";

const TIMEZONE = "Asia/Jakarta";
const REDIS_PREFIX = "work-order:counter:";
const REDIS_TTL_SECONDS = 60 * 60 * 48; // 48h, gives a safe overlap across midnight rolls.

export type WorkOrderNumberDb = {
  insert: (table: typeof workOrderDailyCounters) => {
    values: (values: { counterDate: string; nextNumber: number }) => {
      onConflictDoUpdate: (config: {
        target: typeof workOrderDailyCounters.counterDate;
        set: { nextNumber: ReturnType<typeof sql> };
      }) => {
        returning: (config: {
          nextNumber: typeof workOrderDailyCounters.nextNumber;
        }) => Promise<Array<{ nextNumber: number }>>;
      } & Promise<unknown>;
    };
  };
};

export type WorkOrderNumberRedis = {
  incr: (key: string) => Promise<number>;
  expire: (key: string, seconds: number) => Promise<number | boolean>;
};

// YYMMDD in Asia/Jakarta. Example: 2026-01-10 -> "260110".
export function yyMMddJakarta(now: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: TIMEZONE,
    year: "2-digit",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  let yy = "",
    mm = "",
    dd = "";
  for (const part of parts) {
    if (part.type === "year") yy = part.value;
    else if (part.type === "month") mm = part.value;
    else if (part.type === "day") dd = part.value;
  }
  return `${yy}${mm}${dd}`;
}

// Compose YYMMDD-XXXX from the parts. Pads XXXX to four digits. Never zero —
// counters start at 1 because the first SPK of the day is 0001.
export function formatWorkOrderNumber(yyMMdd: string, sequence: number): string {
  const padded = String(sequence).padStart(4, "0");
  return `${yyMMdd}-${padded}`;
}

// Allocate the next number for today. Tries Redis first; on any failure,
// falls back to the Postgres counter (which is upserted-and-incremented in a
// single atomic statement).
//
// The Postgres fallback row is also UPDATEd opportunistically after a Redis
// success so it stays roughly in sync — useful when Redis is wiped and the
// fallback path takes over later in the day.
export async function allocateWorkOrderNumber(
  db: WorkOrderNumberDb,
  redis: WorkOrderNumberRedis,
  now: Date = new Date(),
): Promise<string> {
  const yyMMdd = yyMMddJakarta(now);
  const seq = await tryRedis(redis, yyMMdd);
  if (seq !== null) {
    // Best-effort fallback sync. Failures are ignored — Redis is authoritative
    // when reachable.
    try {
      await syncPostgresCounter(db, yyMMdd, seq);
    } catch {
      // intentional
    }
    return formatWorkOrderNumber(yyMMdd, seq);
  }
  const fallbackSeq = await allocateFromPostgres(db, yyMMdd);
  return formatWorkOrderNumber(yyMMdd, fallbackSeq);
}

async function tryRedis(redis: WorkOrderNumberRedis, yyMMdd: string): Promise<number | null> {
  try {
    const key = `${REDIS_PREFIX}${yyMMdd}`;
    const value = await redis.incr(key);
    await redis.expire(key, REDIS_TTL_SECONDS);
    return value;
  } catch {
    return null;
  }
}

async function syncPostgresCounter(
  db: WorkOrderNumberDb,
  yyMMdd: string,
  sequence: number,
): Promise<void> {
  const counterDate = `20${yyMMdd.slice(0, 2)}-${yyMMdd.slice(2, 4)}-${yyMMdd.slice(4, 6)}`;
  await db
    .insert(workOrderDailyCounters)
    .values({ counterDate, nextNumber: sequence + 1 })
    .onConflictDoUpdate({
      target: workOrderDailyCounters.counterDate,
      set: { nextNumber: sql`GREATEST(${workOrderDailyCounters.nextNumber}, ${sequence + 1})` },
    });
}

async function allocateFromPostgres(db: WorkOrderNumberDb, yyMMdd: string): Promise<number> {
  const counterDate = `20${yyMMdd.slice(0, 2)}-${yyMMdd.slice(2, 4)}-${yyMMdd.slice(4, 6)}`;
  // Upsert returning the current value, then ++.
  const rows = await db
    .insert(workOrderDailyCounters)
    .values({ counterDate, nextNumber: 2 })
    .onConflictDoUpdate({
      target: workOrderDailyCounters.counterDate,
      set: { nextNumber: sql`${workOrderDailyCounters.nextNumber} + 1` },
    })
    .returning({ nextNumber: workOrderDailyCounters.nextNumber });
  const next = rows[0]?.nextNumber;
  if (next === undefined) {
    throw new Error("Postgres counter upsert returned no row");
  }
  // After the upsert, `nextNumber` is the value AFTER the increment, so the
  // sequence we just allocated is one less than that.
  return next - 1;
}
