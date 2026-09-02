export function isRefreshSuccessPayload(payload: unknown): boolean {
  if (typeof payload !== "object" || payload === null) return false;
  if (!("success" in payload) || payload.success !== true) return false;
  if (!("data" in payload) || typeof payload.data !== "object" || payload.data === null)
    return false;
  if (!("access_token" in payload.data) || typeof payload.data.access_token !== "string")
    return false;
  return true;
}
