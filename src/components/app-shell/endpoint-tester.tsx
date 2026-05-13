"use client";

import { useState } from "react";

// Inline endpoint tester rendered on every Sprint-0 page so the page-to-API
// binding is visible and clickable. The widget hits the configured endpoint
// against the same origin (so the access token in memory and the refresh
// cookie are both honored, once auth lands) and pretty-prints the response.
//
// Usage:
//   <EndpointTester method="GET" path="/api/v1/health" />
//   <EndpointTester method="POST" path="/api/v1/auth/login" body={{ username: "Admin1", password: "Admin123!" }} />

type HttpMethod = "GET" | "POST" | "PATCH" | "DELETE";

const METHOD_PILL_CLASS: Record<HttpMethod, string> = {
  GET: "bg-emerald-100 text-emerald-900",
  POST: "bg-sky-100 text-sky-900",
  PATCH: "bg-amber-100 text-amber-900",
  DELETE: "bg-rose-100 text-rose-900",
};

export function EndpointTester({
  method,
  path,
  body,
  notes,
}: {
  method: HttpMethod;
  path: string;
  body?: unknown;
  notes?: string;
}): React.JSX.Element {
  const [response, setResponse] = useState<string>("Response will appear here...");
  const [status, setStatus] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);

  async function send(): Promise<void> {
    setBusy(true);
    setResponse("Sending...");
    setStatus(null);
    try {
      const init: RequestInit = { method, credentials: "include" };
      if (body !== undefined) {
        init.headers = { "content-type": "application/json" };
        init.body = JSON.stringify(body);
      }
      const res = await fetch(path, init);
      setStatus(res.status);
      const text = await res.text();
      try {
        const parsed: unknown = JSON.parse(text);
        setResponse(JSON.stringify(parsed, null, 2));
      } catch {
        setResponse(text || `(empty body, HTTP ${res.status})`);
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      setResponse(`NETWORK ERROR\n${message}`);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mt-8 w-full">
      <div className="rounded-2xl border border-slate-700 bg-slate-900 p-4 shadow-lg">
        <div className="flex items-center gap-3 font-mono text-base">
          <span
            className={[
              "rounded-md px-3 py-1 text-xs font-bold tracking-wider",
              METHOD_PILL_CLASS[method],
            ].join(" ")}
          >
            {method}
          </span>
          <span className="flex-1 truncate text-amber-50">{path}</span>
          <button
            type="button"
            disabled={busy}
            onClick={send}
            className="rounded-md bg-amber-50 px-4 py-1.5 text-sm font-semibold text-slate-900 hover:bg-amber-100 disabled:opacity-60"
          >
            {busy ? "Sending…" : "Send"}
          </button>
        </div>
      </div>
      <div className="mt-3 rounded-2xl border border-slate-700 bg-slate-900 p-4 shadow-lg">
        {status !== null ? (
          <div className="mb-2 font-mono text-xs text-slate-400">HTTP {status}</div>
        ) : null}
        <pre className="max-h-72 overflow-auto whitespace-pre-wrap break-words font-mono text-xs text-amber-50">
          {response}
        </pre>
      </div>
      {body !== undefined ? (
        <details className="mt-3 rounded-2xl border border-slate-700 bg-slate-900 p-4 shadow-lg">
          <summary className="cursor-pointer font-mono text-xs text-slate-300">
            Request body (preview)
          </summary>
          <pre className="mt-2 max-h-48 overflow-auto whitespace-pre-wrap break-words font-mono text-xs text-amber-50">
            {JSON.stringify(body, null, 2)}
          </pre>
        </details>
      ) : null}
      {notes !== undefined ? <p className="mt-3 text-xs text-slate-500">{notes}</p> : null}
    </div>
  );
}
