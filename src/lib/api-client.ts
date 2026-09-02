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
//   - 401 responses automatically trigger a background token refresh via
//     api-client-refresh.ts (single-flight, with replay and loop guard).
//
// Error mapping:
//   - Any non-2xx response is translated into `{ ok: false, error }` where
//     `error` is the API failure envelope (docs/api-specs/01-conventions.md).
//   - Network errors surface as `{ ok: false, error: { code: "NETWORK_ERROR", ... } }`.

import { shouldAttemptRefresh, executeRefresh, redirectToLogin } from "./api-client-refresh";
const API_BASE = "/api/v1";

let accessToken: string | null = null;

export function setAccessToken(token: string | null): void {
  accessToken = token;
}

export function getAccessToken(): string | null {
  return accessToken;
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

const SESSION_EXPIRED: ApiFailure = {
  ok: false,
  error: { code: "SESSION_EXPIRED", message: "Sesi Anda telah berakhir" },
  status: 401,
};
// Resolves the full URL, builds headers+body, and executes the fetch.
// Returns `null` on network error (callers return the NETWORK_ERROR failure).
// Handles the single-flight 401 → refresh → replay cycle:
//   - Returns the fresh Response on success.
//   - Returns null when refresh fails (caller returns SESSION_EXPIRED).
//   - Returns the original 401 Response when the path is excluded from refresh.
async function executeRequest(
  url: string,
  init: FetchInit,
  _retry: boolean,
): Promise<Response | null | "refresh_failed"> {
  const { body: rawBody, headers: rawHeaders, ...restInit } = init;
  const headers = new Headers(rawHeaders as HeadersInit | undefined);
  if (accessToken !== null) headers.set("authorization", `Bearer ${accessToken}`);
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
    response = await fetch(url, { ...restInit, headers, body, credentials: "include" });
  } catch {
    return null;
  }

  if (response.status === 401 && shouldAttemptRefresh(url, _retry)) {
    const refreshResult = await executeRefresh();
    if (refreshResult.ok) {
      setAccessToken(refreshResult.token);
      return executeRequest(url, init, true);
    }
    setAccessToken(null);
    redirectToLogin(refreshResult.code);
    return "refresh_failed";
  }

  return response;
}
function parseErrorResponse(response: Response, payload: unknown): ApiFailure {
  if (isErrorEnvelope(payload)) {
    return { ok: false, error: payload.error, status: response.status };
  }
  return {
    ok: false,
    error: { code: "MALFORMED_RESPONSE", message: "Respons server tidak valid" },
    status: response.status,
  };
}
function unexpectedResponse(response: Response): ApiFailure {
  return {
    ok: false,
    error: { code: "UNEXPECTED_RESPONSE", message: `HTTP ${response.status}` },
    status: response.status,
  };
}
export async function apiFetch<T>(
  path: string,
  init: FetchInit = {},
  _retry = false,
): Promise<ApiResult<T>> {
  const url = path.startsWith("http") ? path : `${API_BASE}${path}`;
  const result = await executeRequest(url, init, _retry);
  if (result === null)
    return {
      ok: false,
      error: { code: "NETWORK_ERROR", message: "Tidak dapat menghubungi server" },
      status: 0,
    };
  if (result === "refresh_failed") return SESSION_EXPIRED;
  if (result.status === 204) return { ok: true, data: undefined as T };
  const contentType = result.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json"))
    return result.ok ? { ok: true, data: undefined as T } : unexpectedResponse(result);
  const payload: unknown = await result.json();
  if (result.ok && isSuccessEnvelope<T>(payload)) return { ok: true, data: payload.data };
  return parseErrorResponse(result, payload);
}
export async function apiFetchText(
  path: string,
  init: FetchInit = {},
  _retry = false,
): Promise<ApiResult<string>> {
  const url = path.startsWith("http") ? path : `${API_BASE}${path}`;
  const result = await executeRequest(url, init, _retry);
  if (result === null)
    return {
      ok: false,
      error: { code: "NETWORK_ERROR", message: "Tidak dapat menghubungi server" },
      status: 0,
    };
  if (result === "refresh_failed") return SESSION_EXPIRED;
  if (result.ok) return { ok: true, data: await result.text() };
  const contentType = result.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) return unexpectedResponse(result);
  return parseErrorResponse(result, await result.json());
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

type ErrorEnvelope = {
  success: false;
  error: {
    code: string;
    message: string;
    details?: ReadonlyArray<{ field: string; message: string }>;
  };
};
function isErrorEnvelope(payload: unknown): payload is ErrorEnvelope {
  if (typeof payload !== "object" || payload === null) return false;
  if (!("success" in payload && (payload as { success: unknown }).success === false)) return false;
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

export async function apiFetchBlob(
  path: string,
  init: FetchInit = {},
  _retry = false,
): Promise<ApiResult<Blob>> {
  const url = path.startsWith("http") ? path : `${API_BASE}${path}`;
  const result = await executeRequest(url, init, _retry);
  if (result === null)
    return {
      ok: false,
      error: { code: "NETWORK_ERROR", message: "Tidak dapat menghubungi server" },
      status: 0,
    };
  if (result === "refresh_failed") return SESSION_EXPIRED;
  if (result.ok) return { ok: true, data: await result.blob() };
  const contentType = result.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) return unexpectedResponse(result);
  return parseErrorResponse(result, await result.json());
}
