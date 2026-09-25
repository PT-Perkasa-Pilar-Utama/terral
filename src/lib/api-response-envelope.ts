// Shared narrowing for the frontend API failure envelope
// (docs/api-specs/01-conventions.md: `{ success: false, error: { code, message } }`).
// Used by api-client.ts and api-client-refresh.ts; kept in its own module so
// neither imports the other just to reuse this guard.

export type ErrorEnvelope = {
  success: false;
  error: {
    code: string;
    message: string;
    details?: ReadonlyArray<{ field: string; message: string }>;
  };
};

export function isErrorEnvelope(payload: unknown): payload is ErrorEnvelope {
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
