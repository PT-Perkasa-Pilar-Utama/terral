import type { NextRequest } from "next/server";
import { accessCookieHeader } from "../auth.cookies";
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

    const response = jsonOk(result);
    response.headers.append("Set-Cookie", accessCookieHeader(result.access_token));

    return response;
  } catch (err) {
    return jsonFromUnknown(err);
  }
}
