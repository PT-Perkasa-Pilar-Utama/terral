// Cheap read-only probe for the audit module.
// Runs a COUNT on the audit_logs table — the primary table for this module.
// Resolves to { status: "ok" } when the query succeeds, { status: "degraded" }
// otherwise. Never throws.

import { db } from "@/db/client";
import { auditLogs } from "@/db/schema/audit";
import { count } from "drizzle-orm";

export type ModuleProbeResult = { status: "ok" } | { status: "degraded"; reason: string };

export async function probeAuditModule(): Promise<ModuleProbeResult> {
  try {
    await db.select({ n: count() }).from(auditLogs);
    return { status: "ok" };
  } catch (err) {
    const reason = err instanceof Error ? err.message : "unknown error";
    return { status: "degraded", reason };
  }
}
