import type { NextRequest } from "next/server";
import { accessCookieHeader, refreshCookieHeader } from "../auth.cookies";
import { loginRequestSchema } from "./login.schema";
import { loginService } from "./login.service";
import { config } from "@/lib/config";
import { applyHeaders, ipFromRequest, jsonOk, jsonError, jsonFromUnknown } from "@/lib/http";
import { requestLogger } from "@/lib/logger";
import {
  enforceRateLimit,
  LOGIN_RATE_LIMIT_WINDOW_SECONDS,
  rateLimitHeaders,
  UNKNOWN_CLIENT_IP,
} from "@/lib/rate-limit";

export async function loginHandler(req: NextRequest): Promise<Response> {
  const requestId = req.headers.get("x-request-id") ?? "";
  const reqLog = requestLogger(requestId);
  // Declared outside the try so the catch can attach them to failed logins too.
  let quotaHeaders: Record<string, string> = {};

  try {
    // Every attempt counts, valid or not, so guessing is capped per client IP.
    const clientIp = ipFromRequest(req) || UNKNOWN_CLIENT_IP;
    const quota = await enforceRateLimit({
      key: `rate-limit:login:ip:${clientIp}`,
      maxRequests: config.RATE_LIMIT_LOGIN_IP_PER_15M,
      windowSeconds: LOGIN_RATE_LIMIT_WINDOW_SECONDS,
      message: "Terlalu banyak percobaan login. Coba lagi nanti.",
    });
    quotaHeaders = rateLimitHeaders(quota);

    const body = await req.json().catch(() => null);
    const parsed = loginRequestSchema.safeParse(body);

    if (!parsed.success) {
      const fieldErrors = parsed.error.flatten().fieldErrors;
      const details: Array<{ field: string; message: string }> = [];
      for (const [field, messages] of Object.entries(fieldErrors)) {
        if (messages && messages.length > 0) {
          details.push({ field, message: "Field ini wajib diisi" });
        }
      }
      reqLog.warn({ reason: "validation_error" }, "login failed");
      const validationError = jsonError("VALIDATION_ERROR", "Data tidak valid", 400, details);
      applyHeaders(validationError, quotaHeaders);
      return validationError;
    }

    const result = await loginService(parsed.data);

    reqLog.info({ username: parsed.data.username, success: true }, "login succeeded");

    const response = jsonOk({
      access_token: result.access_token,
      expires_in: result.expires_in,
      user: result.user,
    });
    applyHeaders(response, quotaHeaders);

    response.headers.append("Set-Cookie", accessCookieHeader(result.access_token));
    response.headers.append("Set-Cookie", refreshCookieHeader(result.refresh_token));

    return response;
  } catch (err) {
    reqLog.warn({ username: "unknown", success: false, err }, "login failed");
    const errorResponse = jsonFromUnknown(err);
    // A 429 from the limiter leaves quotaHeaders empty, because RateLimitedError
    // already carries its own headers.
    applyHeaders(errorResponse, quotaHeaders);
    return errorResponse;
  }
}
