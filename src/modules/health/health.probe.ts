// Cheap read-only self-probe for the health module.
// The health module itself has no DB table, so this always resolves to "ok".
// It is present so the services aggregator can include it in the map without
// special-casing the health entry.

export type ModuleProbeResult = { status: "ok" } | { status: "degraded"; reason: string };

export async function probeHealthModule(): Promise<ModuleProbeResult> {
  return { status: "ok" };
}
