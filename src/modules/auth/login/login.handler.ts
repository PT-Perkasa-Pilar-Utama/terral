import type { NextRequest } from "next/server";
import { accessCookieHeader, refreshCookieHeader } from "../auth.cookies";
import { loginRequestSchema } from "./login.schema";
import { loginService } from "./login.service";
import { config } from "@/lib/config";
import { RateLimitedError } from "@/lib/errors";
import { applyHeaders, ipFromRequest, jsonOk, jsonError, jsonFromUnknown } from "@/lib/http";
import { requestLogger } from "@/lib/logger";
import {
  enforceRateLimit,
  LOGIN_RATE_LIMIT_WINDOW_SECONDS,
  rateLimitHeaders,
  refundRateLimit,
  UNKNOWN_CLIENT_IP,
} from "@/lib/rate-limit";

const LOGIN_IP_LIMIT_MESSAGE = "Terlalu banyak percobaan login dari jaringan ini. Coba lagi nanti.";
const LOGIN_USERNAME_LIMIT_MESSAGE =
  "Terlalu banyak percobaan login untuk akun ini. Coba lagi nanti.";

export async function loginHandler(req: NextRequest): Promise<Response> {
  const requestId = req.headers.get("x-request-id") ?? "";
  const reqLog = requestLogger(requestId);
  // Declared outside the try so the catch can attach them to failed logins too.
  let quotaHeaders: Record<string, string> = {};
  const clientIp = ipFromRequest(req) || UNKNOWN_CLIENT_IP;
  const ipRateLimitKey = `rate-limit:login:ip:${clientIp}`;

  try {
    // Only failed attempts should burn the budget, so this increments
    // optimistically and refunds on success below. Gated before parsing the
    // body so an already-blocked IP never pays for parsing or password
    // hashing.
    const ipQuota = await enforceRateLimit({
      key: ipRateLimitKey,
      maxRequests: config.RATE_LIMIT_LOGIN_IP_PER_15M,
      windowSeconds: LOGIN_RATE_LIMIT_WINDOW_SECONDS,
      message: LOGIN_IP_LIMIT_MESSAGE,
    });
    quotaHeaders = rateLimitHeaders(ipQuota);

    const body = await req.json().catch(() => null);
    const parsed = loginRequestSchema.safeParse(body);

    if (!parsed.success) {
      // A malformed request is not a real login attempt against an account,
      // so it should not count toward either failure budget.
      await refundRateLimit(ipRateLimitKey);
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

    // A second, independent budget per account: caps guessing one username
    // regardless of how many IPs (or how many coworkers on one shared IP)
    // the requests come from.
    const usernameRateLimitKey = `rate-limit:login:username:${parsed.data.username}`;
    const usernameQuota = await enforceRateLimit({
      key: usernameRateLimitKey,
      maxRequests: config.RATE_LIMIT_LOGIN_USERNAME_PER_15M,
      windowSeconds: LOGIN_RATE_LIMIT_WINDOW_SECONDS,
      message: LOGIN_USERNAME_LIMIT_MESSAGE,
    });
    quotaHeaders = rateLimitHeaders(usernameQuota);

    const result = await loginService(parsed.data);

    // Success is not an attack signal: refund both optimistic increments so
    // a correct login never eats into either failure budget. The headers
    // above still show the pre-refund remaining count.
    await Promise.all([refundRateLimit(ipRateLimitKey), refundRateLimit(usernameRateLimitKey)]);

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
    // RateLimitedError already carries the headers for whichever bucket (IP
    // or username) actually rejected the request. Do not overwrite them with
    // quotaHeaders, which may still hold the other, unrelated bucket's value
    // from an earlier check that succeeded.
    if (!(err instanceof RateLimitedError)) {
      applyHeaders(errorResponse, quotaHeaders);
    }
    return errorResponse;
  }
}
