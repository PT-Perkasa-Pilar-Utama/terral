// Scalar API reference UI for the Terral OpenAPI document. We render the
// Scalar standalone bundle inline against the generated spec at
// /openapi.json (produced by `bunx openapi-gen generate`).
//
// Access: public — internal traffic only sees this behind Nginx.
//
// CSP: the standalone Scalar bundle is loaded from jsdelivr and initialised
// via an inline `<script>` tag. proxy.ts skips its strict CSP for this path
// (see src/proxy.ts) so we can set a route-specific policy here.

import { withAccessKeyAuth } from "@/middleware/rbac";

const HTML = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Terral API Reference</title>
  </head>
  <body>
    <script id="api-reference" data-url="/openapi.json"></script>
    <script src="https://cdn.jsdelivr.net/npm/@scalar/api-reference"></script>
  </body>
</html>`;

const DOCS_CSP = [
  "default-src 'self'",
  "img-src 'self' data: blob: https:",
  "style-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net",
  "font-src 'self' data: https://cdn.jsdelivr.net",
  "script-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net",
  "connect-src 'self' https://cdn.jsdelivr.net",
  "frame-ancestors 'self'",
  "base-uri 'self'",
].join("; ");

function docsHandler(): Response {
  return new Response(HTML, {
    headers: {
      "content-type": "text/html; charset=utf-8",
      "Content-Security-Policy": DOCS_CSP,
    },
  });
}

export const GET = withAccessKeyAuth(docsHandler);
