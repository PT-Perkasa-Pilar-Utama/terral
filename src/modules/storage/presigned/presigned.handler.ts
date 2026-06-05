import type { NextRequest } from "next/server";
import type { AuthUser } from "@/middleware/auth";
import type { RouteContext } from "@/middleware/rbac";
import { jsonOk, jsonFromUnknown } from "@/lib/http";
import { ValidationError } from "@/lib/errors";
import { presignedService } from "./presigned.service";
import { storagePresignedParamsSchema } from "./presigned.schema";

export async function presignedHandler(
  req: NextRequest,
  user: AuthUser,
  ctx: RouteContext,
): Promise<Response> {
  try {
    const paramsParsed = storagePresignedParamsSchema.safeParse(await ctx.params);
    if (!paramsParsed.success) {
      throw new ValidationError("Data tidak valid");
    }
    const { key } = paramsParsed.data;
    const decodedKey = decodeURIComponent(key);

    const data = await presignedService({ key: decodedKey });
    return jsonOk(data);
  } catch (err) {
    return jsonFromUnknown(err);
  }
}
