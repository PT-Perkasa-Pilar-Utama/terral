// Cheap read-only probe for the documents module.
// Runs a COUNT on the vouchers table — the primary table for this module.
// Resolves to { status: "ok" } when the query succeeds, { status: "degraded" }
// otherwise. Never throws.

import { db } from "@/db/client";
import { vouchers } from "@/db/schema";
import { count } from "drizzle-orm";
import { withProbeTimeout } from "@/lib/timeout";
import type { ModuleProbeResult } from "@/modules/health/probe/probe.schema";

export async function probeDocumentsModule(): Promise<ModuleProbeResult> {
  try {
    await withProbeTimeout(db.select({ n: count() }).from(vouchers), "documents probe timed out");
    return { status: "ok" };
  } catch (err) {
    const reason = err instanceof Error ? err.message : "unknown error";
    return { status: "degraded", reason };
  }
}
