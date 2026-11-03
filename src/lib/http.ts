import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import type { DomainError, ErrorDetails } from "./errors";
import { InternalError, RateLimitedError, isDomainError } from "./errors";
import { logger } from "@/lib/logger";

// Response envelope (docs/api-specs/01-conventions.md):
//   Success:    { success: true, data, meta? }
//   Failure:    { success: false, error: { code, message, details? } }

export type SuccessEnvelope<T> = {
  success: true;
  data: T;
  meta?: PaginationMeta;
};

export type ErrorEnvelope = {
  success: false;
  error: {
    code: string;
    message: string;
    details?: ErrorDetails;
  };
};

export type PaginationMeta = {
  page: number;
  limit: number;
  total: number;
};

export function jsonOk<T>(data: T, status = 200, meta?: PaginationMeta): NextResponse {
  const body: SuccessEnvelope<T> =
    meta !== undefined ? { success: true, data, meta } : { success: true, data };
  return NextResponse.json(body, { status });
}

export function jsonError(
  code: string,
  message: string,
  status: number,
  details?: ErrorDetails,
): NextResponse {
  const body: ErrorEnvelope = {
    success: false,
    error: details !== undefined ? { code, message, details } : { code, message },
  };
  return NextResponse.json(body, { status });
}

export function jsonFromDomainError(err: DomainError): NextResponse {
  const response = jsonError(err.code, err.message, err.status, err.details);
  if (err instanceof RateLimitedError) applyHeaders(response, err.headers);
  return response;
}

// Copies headers onto a response. Quota headers go on 429 and success responses alike.
export function applyHeaders(response: Response, headers: Record<string, string>): void {
  for (const [name, value] of Object.entries(headers)) {
    response.headers.set(name, value);
  }
}

// Convert any thrown value into a response. Unknown errors become 500 without
// leaking the stack to the client. The Error instance is logged via Pino for
// server-side diagnostics.
export function jsonFromUnknown(err: unknown): NextResponse {
  if (isDomainError(err)) return jsonFromDomainError(err);
  logger.error({ err }, "unhandled error");
  const internal = new InternalError();
  return jsonFromDomainError(internal);
}

// Extract the client IP from a Next.js request. Reads the first hop of
// `X-Forwarded-For`, falls back to `X-Real-IP`, then to the empty string.
// Used by audit-log writes (technical-specs §5.10.7).
export function ipFromRequest(req: NextRequest | Request): string {
  const headers = req.headers;
  const fwd = headers.get("x-forwarded-for");
  if (fwd) {
    const first = fwd.split(",")[0]?.trim();
    if (first) return first;
  }
  const real = headers.get("x-real-ip");
  if (real) return real.trim();
  return "";
}

// Request id is set by middleware.ts on every request and surfaced back on
// the response. Use this on the server side to correlate logs with the
// client-visible header.
export function requestIdFromRequest(req: NextRequest | Request): string {
  return req.headers.get("x-request-id") ?? "";
}
