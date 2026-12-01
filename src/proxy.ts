import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { applyApiRateLimit, isRateLimitedApiPath } from "@/lib/api-rate-limit";
import type { ApiRateLimitOutcome } from "@/lib/api-rate-limit";
import { applyHeaders } from "@/lib/http";

// Global Next.js proxy (request-pipeline) handler. Next 16 renamed the
// top-level `middleware.ts` convention to `proxy.ts`; the semantics are the
// same. Responsibilities:
//   1. Attach a request id to every request and surface it on the response so
//      logs and the client can correlate.
//   2. Apply baseline security headers (CSP, HSTS, frame, content-type, referrer).
//   3. Rate-limit /api/v1 requests (src/lib/api-rate-limit.ts). A request is keyed
//      by its verified user id, or by client IP when it carries no valid token.
//      Redis outages fail open.
//   4. Leave auth and RBAC to src/middleware/auth.ts and src/middleware/rbac.ts,
//      bound per endpoint.
//
// Auth is bound per endpoint via `withRbac()` (TL-13). This file never rejects a
// request for a missing or bad token. It reads the access token only to choose the
// rate-limit bucket, and never trusts an unverified `sub` for that. Enforcing auth
// here would mean enumerating every public path (the QR redeem endpoint), which is
// fragile.
//
// CSP: we use a per-request nonce so Next.js can inject its own inline
// bootstrap scripts safely. Without this, `script-src 'self'` blocks Next's
// hydration script, which surfaces in the browser as
// "InvariantError: Expected a request ID to be defined for the document via
// self.__next_r" — a downstream symptom of the CSP block.

const SECURITY_HEADERS = {
  "X-Frame-Options": "SAMEORIGIN",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
} as const;

// `NODE_ENV` is set by Next.js itself during `next dev` / `next build` /
// `next start`. `@/lib/config` has no key for it, so this is the one place we
// read it directly.
const IS_DEV = process.env["NODE_ENV"] === "development";

function buildCsp(nonce: string): string {
  // `'strict-dynamic'` lets scripts loaded by the nonce-tagged Next bootstrap
  // execute their own children without each one needing a fresh nonce.
  // React's dev-mode runtime uses `eval()` to reconstruct cross-realm stack
  // traces; production never does. We allow `'unsafe-eval'` only in dev.
  // `'wasm-unsafe-eval'` is required in both dev and prod to compile the
  // zxing-wasm module used by the QR scanner on the Kasir "Pencairan Uang
  // Jalan" page (FE-S4-14). Unlike `'unsafe-eval'`, it only permits
  // WebAssembly compilation, not arbitrary string-to-code eval, so it stays
  // enabled in production.
  const scriptSrc = IS_DEV
    ? `script-src 'self' 'nonce-${nonce}' 'strict-dynamic' 'unsafe-eval' 'wasm-unsafe-eval'`
    : `script-src 'self' 'nonce-${nonce}' 'strict-dynamic' 'wasm-unsafe-eval'`;
  return [
    "default-src 'self'",
    "img-src 'self' data: blob: https://*.amazonaws.com",
    "media-src 'self' blob:",
    // zxing-wasm fetches its .wasm binary from jsdelivr's fastly-fronted
    // origin at runtime (FE-S4-14 QR scanner).
    "connect-src 'self' https://*.amazonaws.com",
    // zxing-wasm decodes frames inside a blob-based Web Worker. Without an
    // explicit worker-src, browsers fall back to default-src, which does not
    // include blob: and blocks worker creation.
    "worker-src 'self' blob:",
    "style-src 'self' 'unsafe-inline'",
    scriptSrc,
    "frame-ancestors 'self'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join("; ");
}

function newRequestId(): string {
  return crypto.randomUUID();
}

function newNonce(): string {
  // 16 bytes of entropy in base64 — Next.js consumes whatever string we set
  // on the `x-nonce` request header.
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return globalThis.btoa(binary);
}

// Shared by allowed and rate-limited responses, so both carry the same request
// id, CSP and security headers.
function decorateResponse(res: NextResponse, requestId: string, csp: string, path: string): void {
  res.headers.set("x-request-id", requestId);
  // The /api/v1/docs route ships the Scalar standalone bundle from a CDN and
  // initializes it via an inline `<script>` element. Both are blocked by the
  // strict CSP we apply elsewhere, so we skip CSP for the docs path and let
  // the route handler set its own (more permissive) header.
  if (!path.startsWith("/api/v1/docs")) {
    res.headers.set("Content-Security-Policy", csp);
  }
  for (const [key, value] of Object.entries(SECURITY_HEADERS)) {
    res.headers.set(key, value);
  }

  // HSTS is applied here too, but the upstream Nginx is the authoritative
  // TLS terminator, so this header is belt-and-braces.
  res.headers.set("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
}

export async function proxy(req: NextRequest): Promise<NextResponse> {
  const requestId = req.headers.get("x-request-id") ?? newRequestId();
  const nonce = newNonce();
  const csp = buildCsp(nonce);
  const path = req.nextUrl.pathname;

  const rateLimit: ApiRateLimitOutcome = isRateLimitedApiPath(path)
    ? await applyApiRateLimit(req)
    : { blocked: null, headers: {} };

  // Forward both the request id and the CSP nonce to Next.js so it can echo
  // them onto its own inline scripts.
  const requestHeaders = new Headers(req.headers);
  requestHeaders.set("x-request-id", requestId);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("Content-Security-Policy", csp);

  // A rate-limited request is answered here and never reaches Next.js.
  const res = rateLimit.blocked ?? NextResponse.next({ request: { headers: requestHeaders } });
  applyHeaders(res, rateLimit.headers);
  decorateResponse(res, requestId, csp, path);
  return res;
}

// Match every path except Next.js static assets and image optimizer output.
// API routes and pages both receive the middleware.
export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
