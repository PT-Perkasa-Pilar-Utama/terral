// Scalar API reference UI for the Terral OpenAPI document. We render the
// Scalar standalone bundle inline against the generated spec at
// /openapi.json (produced by `bunx openapi-gen generate`).
//
// Access: public — internal traffic only sees this behind Nginx.
//
// CSP: the standalone Scalar bundle is loaded from jsdelivr and initialised
// via an inline `<script>` tag. proxy.ts skips its strict CSP for this path
// (see src/proxy.ts) so we can set a route-specific policy here.

import { isValidAccessKey } from "@/middleware/rbac";
import { config } from "@/lib/config";
import type { NextRequest } from "next/server";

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

export function GET(req: NextRequest): Response {
  const isAccessKeyValid = isValidAccessKey(req, config.DOCS_ACCESS_KEY, "x-docs-access-key");

  if (!isAccessKeyValid) {
    const errorHtml = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>API Docs Login</title>
    <style>
      body { font-family: system-ui, sans-serif; background: #f9fafb; display: flex; align-items: center; justify-content: center; height: 100vh; margin: 0; }
      .card { background: white; padding: 2rem; border-radius: 8px; box-shadow: 0 4px 6px -1px rgb(0 0 0 / 0.1); width: 100%; max-width: 400px; box-sizing: border-box; }
      input { width: 100%; padding: 0.75rem; border: 1px solid #d1d5db; border-radius: 6px; margin-bottom: 1rem; box-sizing: border-box; font-size: 1rem; transition: border-color 0.15s, box-shadow 0.15s; }
      input:focus { outline: none; border-color: #2563eb; box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.2); }
      button { width: 100%; padding: 0.75rem; background: #2563eb; color: white; border: none; border-radius: 6px; cursor: pointer; font-weight: 500; font-size: 1rem; }
      button:hover { background: #1d4ed8; }
      h1 { margin-top: 0; font-size: 1.5rem; color: #111827; }
      p { color: #4b5563; margin-bottom: 1.5rem; line-height: 1.5; }
    </style>
  </head>
  <body>
    <div class="card">
      <h1>Terral API Docs</h1>
      <p>Please enter the documentation access key to continue.</p>
      <form method="GET">
        <input type="password" name="access_key" placeholder="Access Key" required autofocus />
        <button type="submit">View Documentation</button>
      </form>
    </div>
  </body>
</html>`;

    return new Response(errorHtml, {
      status: 401,
      headers: {
        "content-type": "text/html; charset=utf-8",
        "Content-Security-Policy": DOCS_CSP,
      },
    });
  }

  const url = new URL(req.url);
  const accessKeyHeader = req.headers.get("x-docs-access-key") ?? req.headers.get("x-access-key");
  const accessKeyQuery = url.searchParams.get("access_key");
  const accessKey = accessKeyHeader ?? accessKeyQuery ?? "";

  const jsonUrl = `/api/v1/docs/openapi.json?access_key=${encodeURIComponent(accessKey)}`;

  const HTML = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Terral API Reference</title>
  </head>
  <body>
    <script id="api-reference" data-url="${jsonUrl}"></script>
    <script src="https://cdn.jsdelivr.net/npm/@scalar/api-reference"></script>
  </body>
</html>`;

  return new Response(HTML, {
    headers: {
      "content-type": "text/html; charset=utf-8",
      "Content-Security-Policy": DOCS_CSP,
    },
  });
}
