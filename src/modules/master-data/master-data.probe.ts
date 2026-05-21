// Cheap read-only probe for the master-data module.
// Runs a COUNT on the customers table — the primary table for this module.
// Resolves to { status: "ok" } when the query succeeds, { status: "degraded" }
// otherwise. Never throws.

import { db } from "@/db/client";
import { customers } from "@/db/schema";
import { count } from "drizzle-orm";

export type ModuleProbeResult = { status: "ok" } | { status: "degraded"; reason: string };

export async function probeMasterDataModule(): Promise<ModuleProbeResult> {
  try {
    await db.select({ n: count() }).from(customers);
    return { status: "ok" };
  } catch (err) {
    const reason = err instanceof Error ? err.message : "unknown error";
    return { status: "degraded", reason };
  }
}
