import type { NextRequest } from "next/server";
import { refreshService } from "./refresh.service";
import { jsonOk, jsonFromUnknown, ipFromRequest } from "@/lib/http";
import { REFRESH_COOKIE_NAME } from "@terral/shared";

export async function refreshHandler(req: NextRequest): Promise<Response> {
  try {
    const refreshToken = req.cookies.get(REFRESH_COOKIE_NAME)?.value ?? null;
    const ipAddress = ipFromRequest(req);

    const result = await refreshService({
      refreshToken,
      ipAddress,
    });

    return jsonOk(result);
  } catch (err) {
    return jsonFromUnknown(err);
  }
}
