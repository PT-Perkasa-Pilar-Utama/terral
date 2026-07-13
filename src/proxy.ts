import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

// Global Next.js proxy (request-pipeline) handler. Next 16 renamed the
// top-level `middleware.ts` convention to `proxy.ts`; the semantics are the
// same. Responsibilities:
//   1. Attach a request id to every request and surface it on the response so
//      logs and the client can correlate.
//   2. Apply baseline security headers (CSP, HSTS, frame, content-type, referrer).
//   3. Keep request/auth/RBAC concerns out of here — those run in
//      src/middleware/auth.ts and src/middleware/rbac.ts, bound per endpoint.
//
// Auth is bound per endpoint via `withRbac()` (TL-13) — proxy.ts must not
// inspect Authorization headers, because the matcher would have to enumerate
// every public path (the QR redeem endpoint) and the inverse is fragile.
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
// `next start`. This is the one place we read it directly instead of going
// through `@/lib/config`, because proxy.ts runs at edge runtime.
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
    "connect-src 'self' https://*.amazonaws.com https://fastly.jsdelivr.net",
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

export function proxy(req: NextRequest): NextResponse {
  const requestId = req.headers.get("x-request-id") ?? newRequestId();
  const nonce = newNonce();
  const csp = buildCsp(nonce);

  // Forward both the request id and the CSP nonce to Next.js so it can echo
  // them onto its own inline scripts.
  const requestHeaders = new Headers(req.headers);
  requestHeaders.set("x-request-id", requestId);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("Content-Security-Policy", csp);

  const res = NextResponse.next({ request: { headers: requestHeaders } });

  res.headers.set("x-request-id", requestId);
  // The /api/v1/docs route ships the Scalar standalone bundle from a CDN and
  // initializes it via an inline `<script>` element. Both are blocked by the
  // strict CSP we apply elsewhere, so we skip CSP for the docs path and let
  // the route handler set its own (more permissive) header.
  const path = req.nextUrl.pathname;
  if (!path.startsWith("/api/v1/docs")) {
    res.headers.set("Content-Security-Policy", csp);
  }
  for (const [key, value] of Object.entries(SECURITY_HEADERS)) {
    res.headers.set(key, value);
  }

  // HSTS is applied here too, but the upstream Nginx is the authoritative
  // TLS terminator, so this header is belt-and-braces.
  res.headers.set("Strict-Transport-Security", "max-age=31536000; includeSubDomains");

  return res;
}

// Match every path except Next.js static assets and image optimizer output.
// API routes and pages both receive the middleware.
export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
