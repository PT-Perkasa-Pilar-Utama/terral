import type { NextRequest } from "next/server";
import { exportService } from "./export.service";
import { auditExportRequestSchema } from "./export.schema";
import { RateLimitedError, ValidationError } from "@/lib/errors";
import { redis } from "@/lib/redis";
import { logger } from "@/lib/logger";
import type { AuthUser } from "@/middleware/auth";

/**
 * Handle POST /audit/export requests to export audit logs as XLSX.
 */
export async function exportHandler(req: NextRequest, user: AuthUser): Promise<Response> {
  let body = {};
  try {
    body = await req.json();
  } catch {
    // Safe fallback for empty request body
  }

  const parsed = auditExportRequestSchema.safeParse(body);
  if (!parsed.success) {
    const fieldErrors = parsed.error.flatten().fieldErrors;
    const details: Array<{ field: string; message: string }> = [];
    for (const [field, messages] of Object.entries(fieldErrors)) {
      if (messages && messages.length > 0) {
        details.push({ field, message: messages[0] ?? "" });
      }
    }
    throw new ValidationError("Data tidak valid", details);
  }

  const actorId = user.id;
  const ipAddress = req.headers.get("x-forwarded-for") ?? null;

  // Rate Limiting: max 5 exports per minute per user
  try {
    const redisKey = `rate-limit:audit-export:${actorId}`;
    const count = await redis.incr(redisKey);
    if (count === 1) {
      await redis.expire(redisKey, 60);
    }
    if (count > 5) {
      throw new RateLimitedError("Ekspor terlalu sering. Maksimal 5 kali per menit.");
    }
  } catch (redisErr) {
    if (redisErr instanceof RateLimitedError) {
      throw redisErr;
    }
    logger.warn({ err: redisErr }, "Redis rate limiting failed. Bypassing.");
  }

  const { buffer, row_count } = await exportService({
    ...parsed.data,
    actorId,
    ipAddress,
  });

  const dateStr = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(new Date());

  return new Response(new Uint8Array(buffer), {
    status: 200,
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename=audit-trail-${dateStr}.xlsx`,
      "X-Row-Count": String(row_count),
    },
  });
}
