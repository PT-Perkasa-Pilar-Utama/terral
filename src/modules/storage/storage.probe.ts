// Cheap read-only probe for the storage module.
// Probes S3 bucket reachability with a HEAD on the probe key — storage has no
// DB table of its own. Resolves to { status: "ok" } when the bucket is
// reachable, { status: "degraded" } otherwise. Never throws.

import { S3Client } from "bun";
import { config } from "@/lib/config";

export type ModuleProbeResult = { status: "ok" } | { status: "degraded"; reason: string };

export async function probeStorageModule(): Promise<ModuleProbeResult> {
  try {
    const client = new S3Client({
      accessKeyId: config.S3_ACCESS_KEY,
      secretAccessKey: config.S3_SECRET_KEY,
      region: config.S3_REGION,
      bucket: config.S3_BUCKET,
    });
    const probeKey = `${config.S3_BUCKET_PREFIX}.health-probe`;
    try {
      await client.file(probeKey).stat();
    } catch (err) {
      if (err instanceof Error && /NoSuchKey|NotFound|404/i.test(err.message)) {
        return { status: "ok" };
      }
      throw err;
    }
    return { status: "ok" };
  } catch (err) {
    const reason = err instanceof Error ? err.message : "S3 unreachable";
    return { status: "degraded", reason };
  }
}
