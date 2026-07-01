// Typed fetch wrapper for the frontend. Returns a discriminated union so
// callers handle success and failure explicitly instead of try/catch around a
// magic Response object.
//
// Auth flow:
//   - The access token is in the `terral_access` HttpOnly cookie; the browser
//     sends it automatically on requests to /api/v1/*.
//   - The refresh token is in the `terral_refresh` HttpOnly cookie; the
//     browser sends it automatically on requests to /api/v1/auth/*.
//   - `setAccessToken` keeps bearer-token support for non-cookie clients.
//
// Error mapping:
//   - Any non-2xx response is translated into `{ ok: false, error }` where
//     `error` is the API failure envelope (docs/api-specs/01-conventions.md).
//   - Network errors surface as `{ ok: false, error: { code: "NETWORK_ERROR", ... } }`.

const API_BASE = "/api/v1";

let accessToken: string | null = null;

export function setAccessToken(token: string | null): void {
  accessToken = token;
}

export function getAccessToken(): string | null {
  return accessToken;
}

function handleUnauthorizedResponse(response: Response): void {
  if (response.status === 401) {
    if (typeof window !== "undefined" && window.location.pathname !== "/login") {
      setAccessToken(null);
      window.location.replace("/login");
    }
  }
}

export type ApiSuccess<T> = { ok: true; data: T };
export type ApiFailure = {
  ok: false;
  error: {
    code: string;
    message: string;
    details?: ReadonlyArray<{ field: string; message: string }>;
  };
  status: number;
};
export type ApiResult<T> = ApiSuccess<T> | ApiFailure;

type FetchInit = Omit<RequestInit, "body"> & { body?: unknown };

export async function apiFetch<T>(path: string, init: FetchInit = {}): Promise<ApiResult<T>> {
  const url = path.startsWith("http") ? path : `${API_BASE}${path}`;
  const headers = new Headers(init.headers);
  if (accessToken !== null) {
    headers.set("authorization", `Bearer ${accessToken}`);
  }

  const { body: rawBody, ...restInit } = init;
  let body: BodyInit | null = null;
  if (rawBody !== undefined && rawBody !== null) {
    if (rawBody instanceof FormData || rawBody instanceof Blob) {
      body = rawBody;
    } else {
      headers.set("content-type", "application/json");
      body = JSON.stringify(rawBody);
    }
  }

  let response: Response;
  try {
    response = await fetch(url, {
      ...restInit,
      headers,
      body,
      credentials: "include",
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Tidak dapat menghubungi server";
    return {
      ok: false,
      error: { code: "NETWORK_ERROR", message },
      status: 0,
    };
  }

  handleUnauthorizedResponse(response);

  if (response.status === 204) {
    return { ok: true, data: undefined as T };
  }

  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) {
    if (response.ok) {
      // Non-JSON 2xx (e.g. HTML print page). Caller should not use apiFetch
      // for those, but fall back gracefully.
      return { ok: true, data: undefined as T };
    }
    return {
      ok: false,
      error: {
        code: "UNEXPECTED_RESPONSE",
        message: `HTTP ${response.status}`,
      },
      status: response.status,
    };
  }

  const payload: unknown = await response.json();
  if (response.ok && isSuccessEnvelope<T>(payload)) {
    return { ok: true, data: payload.data };
  }
  if (!response.ok && isErrorEnvelope(payload)) {
    return { ok: false, error: payload.error, status: response.status };
  }
  return {
    ok: false,
    error: {
      code: "MALFORMED_RESPONSE",
      message: "Respons server tidak valid",
    },
    status: response.status,
  };
}

function isSuccessEnvelope<T>(payload: unknown): payload is { success: true; data: T } {
  return (
    typeof payload === "object" &&
    payload !== null &&
    "success" in payload &&
    (payload as { success: unknown }).success === true &&
    "data" in payload
  );
}

function isErrorEnvelope(payload: unknown): payload is ApiFailure["error"] extends infer _
  ? {
      success: false;
      error: {
        code: string;
        message: string;
        details?: ReadonlyArray<{ field: string; message: string }>;
      };
    }
  : never {
  if (typeof payload !== "object" || payload === null) return false;
  if (!("success" in payload) || (payload as { success: unknown }).success !== false) return false;
  if (!("error" in payload)) return false;
  const error = (payload as { error: unknown }).error;
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    "message" in error &&
    typeof (error as { code: unknown }).code === "string" &&
    typeof (error as { message: unknown }).message === "string"
  );
}

export async function apiFetchText(path: string, init: FetchInit = {}): Promise<ApiResult<string>> {
  const url = path.startsWith("http") ? path : `${API_BASE}${path}`;
  const headers = new Headers(init.headers);
  if (accessToken !== null) {
    headers.set("authorization", `Bearer ${accessToken}`);
  }

  const { body: rawBody, ...restInit } = init;
  let body: BodyInit | null = null;
  if (rawBody !== undefined && rawBody !== null) {
    if (rawBody instanceof FormData || rawBody instanceof Blob) {
      body = rawBody;
    } else {
      headers.set("content-type", "application/json");
      body = JSON.stringify(rawBody);
    }
  }

  let response: Response;
  try {
    response = await fetch(url, {
      ...restInit,
      headers,
      body,
      credentials: "include",
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Tidak dapat menghubungi server";
    return {
      ok: false,
      error: { code: "NETWORK_ERROR", message },
      status: 0,
    };
  }

  handleUnauthorizedResponse(response);

  if (response.ok) {
    const text = await response.text();
    return { ok: true, data: text };
  }

  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) {
    return {
      ok: false,
      error: {
        code: "UNEXPECTED_RESPONSE",
        message: `HTTP ${response.status}`,
      },
      status: response.status,
    };
  }

  const payload: unknown = await response.json();
  if (isErrorEnvelope(payload)) {
    return { ok: false, error: payload.error, status: response.status };
  }
  return {
    ok: false,
    error: {
      code: "MALFORMED_RESPONSE",
      message: "Respons server tidak valid",
    },
    status: response.status,
  };
}

export async function apiFetchBlob(path: string, init: FetchInit = {}): Promise<ApiResult<Blob>> {
  const url = path.startsWith("http") ? path : `${API_BASE}${path}`;
  const headers = new Headers(init.headers);
  if (accessToken !== null) {
    headers.set("authorization", `Bearer ${accessToken}`);
  }

  const { body: rawBody, ...restInit } = init;
  let body: BodyInit | null = null;
  if (rawBody !== undefined && rawBody !== null) {
    if (rawBody instanceof FormData || rawBody instanceof Blob) {
      body = rawBody;
    } else {
      headers.set("content-type", "application/json");
      body = JSON.stringify(rawBody);
    }
  }

  let response: Response;
  try {
    response = await fetch(url, {
      ...restInit,
      headers,
      body,
      credentials: "include",
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Tidak dapat menghubungi server";
    return {
      ok: false,
      error: { code: "NETWORK_ERROR", message },
      status: 0,
    };
  }

  handleUnauthorizedResponse(response);

  if (response.ok) {
    const blob = await response.blob();
    return { ok: true, data: blob };
  }

  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) {
    return {
      ok: false,
      error: {
        code: "UNEXPECTED_RESPONSE",
        message: `HTTP ${response.status}`,
      },
      status: response.status,
    };
  }

  const payload: unknown = await response.json();
  if (isErrorEnvelope(payload)) {
    return { ok: false, error: payload.error, status: response.status };
  }
  return {
    ok: false,
    error: {
      code: "MALFORMED_RESPONSE",
      message: "Respons server tidak valid",
    },
    status: response.status,
  };
}
