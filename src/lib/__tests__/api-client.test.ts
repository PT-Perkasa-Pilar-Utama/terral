import { describe, it, expect, beforeEach, afterAll, mock } from "bun:test";

// ---------------------------------------------------------------------------
// Browser environment shim — must be installed before module import so that
// api-client-refresh.ts sees window.location when redirectToLogin() is called.
// ---------------------------------------------------------------------------
const replaceMock = mock((_url: string) => {});

const locationShim = {
  pathname: "/dashboard",
  search: "",
  replace: replaceMock,
};

(globalThis as Record<string, unknown>).window = { location: locationShim };

// ---------------------------------------------------------------------------
// Fetch mock — installed before module import so the modules capture the
// global reference on first load.
// ---------------------------------------------------------------------------
const fetchMock = mock(async (_url: RequestInfo | URL, _init?: RequestInit): Promise<Response> => {
  return new Response("{}", { status: 200, headers: { "content-type": "application/json" } });
});

globalThis.fetch = fetchMock as unknown as typeof globalThis.fetch;

// ---------------------------------------------------------------------------
// Module imports (dynamic so they pick up the shims above)
// ---------------------------------------------------------------------------
const { apiFetch, setAccessToken, getAccessToken } = await import("@/lib/api-client");
const { _resetForTest } = await import("@/lib/api-client-refresh");

// ---------------------------------------------------------------------------
// Response builder helpers
// ---------------------------------------------------------------------------
function jsonRes(body: unknown, status: number): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

function okRes(data: unknown = {}): Response {
  return jsonRes({ success: true, data }, 200);
}

function errRes(code: string, status: number): Response {
  return jsonRes({ success: false, error: { code, message: "test error" } }, status);
}

function refreshOkRes(token: string): Response {
  return jsonRes({ success: true, data: { access_token: token, expires_in: 3600 } }, 200);
}

function isRefreshCall(url: RequestInfo | URL): boolean {
  return url.toString().includes("/api/v1/auth/refresh");
}

// ---------------------------------------------------------------------------
// Reset between tests
// ---------------------------------------------------------------------------
beforeEach(() => {
  setAccessToken(null);
  fetchMock.mockReset();
  replaceMock.mockReset();
  locationShim.pathname = "/dashboard";
  locationShim.search = "";
  _resetForTest();
});

afterAll(() => {
  delete (globalThis as Record<string, unknown>).window;
});

// ---------------------------------------------------------------------------
// Test suite
// ---------------------------------------------------------------------------
describe("apiFetch — silent 401 refresh", () => {
  it("3 concurrent 401s trigger exactly 1 /auth/refresh call and all succeed", async () => {
    let nonRefreshCalls = 0;
    fetchMock.mockImplementation(async (url: RequestInfo | URL) => {
      if (isRefreshCall(url)) return refreshOkRes("tok-new");
      nonRefreshCalls++;
      // First 3 calls: original requests hit 401. Replayed calls: succeed.
      return nonRefreshCalls <= 3 ? errRes("UNAUTHORIZED", 401) : okRes({ id: "1" });
    });

    const [r1, r2, r3] = await Promise.all([
      apiFetch("/items"),
      apiFetch("/items"),
      apiFetch("/items"),
    ]);

    expect(r1.ok).toBe(true);
    expect(r2.ok).toBe(true);
    expect(r3.ok).toBe(true);

    const refreshCalls = fetchMock.mock.calls.filter(([u]) => isRefreshCall(u));
    expect(refreshCalls).toHaveLength(1);
  });

  it("updates in-memory access token to the new value after successful refresh", async () => {
    setAccessToken("old-token");
    let firstCall = true;
    fetchMock.mockImplementation(async (url: RequestInfo | URL) => {
      if (isRefreshCall(url)) return refreshOkRes("updated-token");
      if (firstCall) {
        firstCall = false;
        return errRes("UNAUTHORIZED", 401);
      }
      return okRes({});
    });

    await apiFetch("/protected");

    expect(getAccessToken()).toBe("updated-token");
  });

  it("401 on /auth/login does not trigger auto-refresh", async () => {
    fetchMock.mockImplementation(async () => errRes("INVALID_CREDENTIALS", 401));

    const result = await apiFetch("/auth/login", {
      method: "POST",
      body: { username: "x", password: "y" },
    });

    expect(result.ok).toBe(false);
    const refreshCalls = fetchMock.mock.calls.filter(([u]) => isRefreshCall(u));
    expect(refreshCalls).toHaveLength(0);
    // Exactly 1 fetch call total: the login attempt itself.
    expect(fetchMock.mock.calls).toHaveLength(1);
  });

  it("401 on /auth/refresh returns failure without triggering a nested refresh or redirect", async () => {
    fetchMock.mockImplementation(async () => errRes("REFRESH_EXPIRED", 401));

    const result = await apiFetch("/auth/refresh", { method: "POST" });

    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.status).toBe(401);
    // Only the /auth/refresh call itself — shouldAttemptRefresh returned false.
    expect(fetchMock.mock.calls).toHaveLength(1);
    expect(replaceMock.mock.calls).toHaveLength(0);
  });

  it("clears token and redirects to /login?returnTo when refresh fails", async () => {
    setAccessToken("valid-token");
    locationShim.pathname = "/work-orders/123";
    locationShim.search = "?tab=details";
    let firstCall = true;
    fetchMock.mockImplementation(async (url: RequestInfo | URL) => {
      if (isRefreshCall(url)) return errRes("REFRESH_EXPIRED", 401);
      if (firstCall) {
        firstCall = false;
        return errRes("UNAUTHORIZED", 401);
      }
      return okRes({});
    });

    const result = await apiFetch("/protected");

    expect(result.ok).toBe(false);
    expect(getAccessToken()).toBeNull();
    expect(replaceMock.mock.calls).toHaveLength(1);
    const redirected = String(replaceMock.mock.calls[0]?.[0] ?? "");
    expect(redirected).toContain("/login?returnTo=");
    expect(redirected).toContain(encodeURIComponent("/work-orders/123?tab=details"));
    expect(redirected).not.toContain("reason=");
  });

  it("clears token and redirects with reason=session_revoked when refresh fails with SESSION_REVOKED", async () => {
    setAccessToken("valid-token");
    locationShim.pathname = "/work-orders/456";
    locationShim.search = "?tab=ongoing";
    let firstCall = true;
    fetchMock.mockImplementation(async (url: RequestInfo | URL) => {
      if (isRefreshCall(url)) return errRes("SESSION_REVOKED", 401);
      if (firstCall) {
        firstCall = false;
        return errRes("UNAUTHORIZED", 401);
      }
      return okRes({});
    });

    const result = await apiFetch("/protected");

    expect(result.ok).toBe(false);
    expect(getAccessToken()).toBeNull();
    expect(replaceMock.mock.calls).toHaveLength(1);
    const redirected = String(replaceMock.mock.calls[0]?.[0] ?? "");
    expect(redirected).toContain("/login?returnTo=");
    expect(redirected).toContain(encodeURIComponent("/work-orders/456?tab=ongoing"));
    expect(redirected).toContain("&reason=session_revoked");
  });

  it("handles non-JSON error response during refresh gracefully and redirects without reason param", async () => {
    setAccessToken("valid-token");
    locationShim.pathname = "/work-orders/789";
    locationShim.search = "";
    let firstCall = true;
    fetchMock.mockImplementation(async (url: RequestInfo | URL) => {
      if (isRefreshCall(url)) {
        return new Response("502 Bad Gateway", {
          status: 502,
          headers: { "content-type": "text/html" },
        });
      }
      if (firstCall) {
        firstCall = false;
        return errRes("UNAUTHORIZED", 401);
      }
      return okRes({});
    });

    const result = await apiFetch("/protected");

    expect(result.ok).toBe(false);
    expect(getAccessToken()).toBeNull();
    expect(replaceMock.mock.calls).toHaveLength(1);
    const redirected = String(replaceMock.mock.calls[0]?.[0] ?? "");
    expect(redirected).toContain("/login?returnTo=");
    expect(redirected).not.toContain("reason=");
  });

  it("does not attempt a second refresh when the replayed request also returns 401", async () => {
    fetchMock.mockImplementation(async (url: RequestInfo | URL) => {
      if (isRefreshCall(url)) return refreshOkRes("tok-new");
      // Always 401 — even on replay (e.g. account revoked after token was issued)
      return errRes("FORBIDDEN", 401);
    });

    const result = await apiFetch("/restricted");

    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.status).toBe(401);

    const refreshCalls = fetchMock.mock.calls.filter(([u]) => isRefreshCall(u));
    expect(refreshCalls).toHaveLength(1);

    const protectedCalls = fetchMock.mock.calls.filter(([u]) => !isRefreshCall(u));
    expect(protectedCalls).toHaveLength(2); // original + 1 replay only
  });
});
