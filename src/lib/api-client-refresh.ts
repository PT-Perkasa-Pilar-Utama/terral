// Silent token refresh helper for api-client.ts.
//
// Single-flight: multiple concurrent 401s share one POST /api/v1/auth/refresh
// call. All callers await the same promise and receive the same resolved value.
//
// Guards:
//   - Requests to /api/v1/auth/* skip refresh entirely (no nesting).
//   - Replayed requests carry _retry=true to stop loops on persistent 401s.

const AUTH_PATH_PREFIX = "/api/v1/auth/";
const REFRESH_ENDPOINT = `${AUTH_PATH_PREFIX}refresh`;

export type RefreshResult = { ok: true; token: string } | { ok: false; code?: string };

let refreshPromise: Promise<RefreshResult> | null = null;

type RefreshSuccessPayload = {
  success: true;
  data: {
    access_token: string;
    expires_in: number;
  };
};

function isRefreshSuccessPayload(payload: unknown): payload is RefreshSuccessPayload {
  if (typeof payload !== "object" || payload === null) return false;
  if ((payload as { success?: unknown }).success !== true) return false;
  const data = (payload as { data?: unknown }).data;
  if (typeof data !== "object" || data === null) return false;
  return typeof (data as { access_token?: unknown }).access_token === "string";
}

function extractPathname(url: string): string {
  if (!url.startsWith("http")) return url;
  try {
    return new URL(url).pathname;
  } catch {
    return url;
  }
}

// Returns false when the URL must NOT trigger an auto-refresh:
//   - _retry=true: already a replay, prevent infinite loops.
//   - Path under /api/v1/auth/*: prevents nested refresh calls.
export function shouldAttemptRefresh(url: string, isRetry: boolean): boolean {
  if (isRetry) return false;
  return !extractPathname(url).startsWith(AUTH_PATH_PREFIX);
}

async function callRefreshEndpoint(): Promise<RefreshResult> {
  try {
    const response = await fetch(REFRESH_ENDPOINT, {
      method: "POST",
      credentials: "include",
    });
    if (!response.ok) {
      try {
        const errPayload: unknown = await response.json();
        if (
          typeof errPayload === "object" &&
          errPayload !== null &&
          "error" in errPayload &&
          typeof (errPayload as { error: unknown }).error === "object" &&
          (errPayload as { error: unknown }).error !== null &&
          "code" in (errPayload as { error: { code?: unknown } }).error &&
          typeof (errPayload as { error: { code: unknown } }).error.code === "string"
        ) {
          return { ok: false, code: (errPayload as { error: { code: string } }).error.code };
        }
      } catch {
        // fail-safe to generic failure on malformed/non-JSON bodies
      }
      return { ok: false };
    }
    const payload: unknown = await response.json();
    if (!isRefreshSuccessPayload(payload)) return { ok: false };
    return { ok: true, token: payload.data.access_token };
  } catch {
    return { ok: false };
  }
}

// Executes a background token refresh. If a refresh is already in-flight,
// returns the same pending promise so only one network call is made.
// Returns the RefreshResult indicating success with access token or failure with optional error code.
export async function executeRefresh(): Promise<RefreshResult> {
  if (refreshPromise === null) {
    refreshPromise = (async () => {
      try {
        return await callRefreshEndpoint();
      } finally {
        refreshPromise = null;
      }
    })();
  }
  return await refreshPromise;
}

// Redirects the browser to /login, encoding the current path+query as returnTo.
// When reason is SESSION_REVOKED, appends &reason=session_revoked.
// No-ops in server-side (SSR) environments.
export function redirectToLogin(reason?: string | null): void {
  if (typeof window === "undefined") return;
  if (window.location.pathname === "/login") return;
  const returnTo = window.location.pathname + window.location.search;
  const reasonParam = reason === "SESSION_REVOKED" ? "&reason=session_revoked" : "";
  window.location.replace(`/login?returnTo=${encodeURIComponent(returnTo)}${reasonParam}`);
}

/** @internal — reset module state between bun:test cases. */
export function _resetForTest(): void {
  refreshPromise = null;
}
