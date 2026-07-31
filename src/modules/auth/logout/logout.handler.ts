import type { NextRequest } from "next/server";
import { clearAccessCookieHeader, clearRefreshCookieHeader } from "../auth.cookies";
import { logoutService } from "./logout.service";
import { jsonOk, jsonFromUnknown, ipFromRequest } from "@/lib/http";

import { REFRESH_COOKIE_NAME } from "@terral/shared";
import type { AuthUser } from "@/middleware/auth";

export async function logoutHandler(req: NextRequest, user: AuthUser): Promise<Response> {
  try {
    const refreshToken = req.cookies.get(REFRESH_COOKIE_NAME)?.value ?? null;
    const ipAddress = ipFromRequest(req);

    const result = await logoutService({
      refreshToken,
      actorId: user.id,
      ipAddress,
    });

    const response = jsonOk(result);

    response.headers.append("Set-Cookie", clearAccessCookieHeader());
    response.headers.append("Set-Cookie", clearRefreshCookieHeader());

    return response;
  } catch (err) {
    return jsonFromUnknown(err);
  }
}
