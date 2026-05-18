import type { NextRequest } from "next/server";
import { logoutService } from "./logout.service";
import { jsonOk, jsonFromUnknown, ipFromRequest } from "@/lib/http";

import { REFRESH_COOKIE_NAME } from "@terral/shared";
import type { AuthUser } from "@/middleware/auth";

const REFRESH_COOKIE_PATH = "/api/v1/auth";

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

    // Clear the refresh token cookie per docs/api-specs/02-authentication.md
    response.headers.set(
      "Set-Cookie",
      `${REFRESH_COOKIE_NAME}=; HttpOnly; Secure; SameSite=Strict; Max-Age=0; Path=${REFRESH_COOKIE_PATH}`,
    );

    return response;
  } catch (err) {
    return jsonFromUnknown(err);
  }
}
