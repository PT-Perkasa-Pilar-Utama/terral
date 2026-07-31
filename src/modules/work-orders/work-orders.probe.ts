// Cheap read-only probe for the work-orders module.
// Runs a COUNT on the work_orders table — the primary table for this module.
// Resolves to { status: "ok" } when the query succeeds, { status: "degraded" }
// otherwise. Never throws.

import { db } from "@/db/client";
import { workOrders } from "@/db/schema";
import { count } from "drizzle-orm";
import { withProbeTimeout } from "@/lib/timeout";
import type { ModuleProbeResult } from "@/modules/health/probe/probe.schema";

export async function probeWorkOrdersModule(): Promise<ModuleProbeResult> {
  try {
    await withProbeTimeout(
      db.select({ n: count() }).from(workOrders),
      "work-orders probe timed out",
    );
    return { status: "ok" };
  } catch (err) {
    const reason = err instanceof Error ? err.message : "unknown error";
    return { status: "degraded", reason };
  }
}
