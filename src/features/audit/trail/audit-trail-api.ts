import { apiFetch, apiFetchText, apiFetchBlob } from "@/lib/api-client";
import type { ApiResult } from "@/lib/api-client";
import type { AuditFilters, AuditLog, RecordOption, RecordOptionItem } from "./audit-trail.model";

const RECORD_OPTIONS_LIMIT = 20;

// Source for the Record ID filter dropdown (AC-14.02). The API `record_id` is
// the SPK number string, used both as the displayed label and the value the
// audit list filter submits back. Throws so useAutocomplete can surface errors.
export async function fetchRecordOptions(
  query: string,
  signal: AbortSignal,
): Promise<RecordOptionItem[]> {
  const params = new URLSearchParams();
  if (query) params.set("q", query);
  params.set("limit", String(RECORD_OPTIONS_LIMIT));

  const res = await apiFetch<RecordOption[]>(`/audit/record-options?${params.toString()}`, {
    signal,
  });
  if (!res.ok) throw new Error(res.error.message);

  return res.data.map((row) => ({
    id: row.record_id,
    name: row.record_id,
  }));
}

export type GetAuditLogsParams = AuditFilters & {
  page: number;
  limit: number;
};

export type AuditMeta = { page: number; limit: number; total: number };

export type GetAuditLogsResponse = {
  data: AuditLog[];
  meta: AuditMeta;
};

const isAuditMeta = (value: unknown): value is AuditMeta =>
  typeof value === "object" &&
  value !== null &&
  "page" in value &&
  "limit" in value &&
  "total" in value &&
  typeof value.page === "number" &&
  typeof value.limit === "number" &&
  typeof value.total === "number";

const isAuditListEnvelope = (
  value: unknown,
): value is { success: true; data: AuditLog[]; meta: AuditMeta } =>
  typeof value === "object" &&
  value !== null &&
  "success" in value &&
  value.success === true &&
  "data" in value &&
  Array.isArray(value.data) &&
  "meta" in value &&
  isAuditMeta(value.meta);

export async function getAuditLogs(
  params: GetAuditLogsParams,
): Promise<ApiResult<GetAuditLogsResponse>> {
  const query = new URLSearchParams();

  if (params.module) query.set("module", params.module);
  if (params.action) query.set("action", params.action);
  if (params.record_id) query.set("record_id", params.record_id);
  if (params.date_from) query.set("date_from", params.date_from);
  if (params.date_to) query.set("date_to", params.date_to);
  if (params.user_id) query.set("user_id", params.user_id);

  query.set("page", String(params.page));
  query.set("limit", String(params.limit));

  // apiFetch only returns the envelope `data` field and discards the sibling
  // `meta` (pagination). Parse the raw envelope so `meta` survives.
  const res = await apiFetchText(`/audit?${query.toString()}`);
  if (!res.ok) return res;

  let payload: unknown;
  try {
    payload = JSON.parse(res.data);
  } catch {
    payload = null;
  }

  if (isAuditListEnvelope(payload)) {
    return { ok: true, data: { data: payload.data, meta: payload.meta } };
  }

  return {
    ok: false,
    error: { code: "MALFORMED_RESPONSE", message: "Respons server tidak valid" },
    status: 200,
  };
}

export async function exportAuditLogs(filters: AuditFilters): Promise<ApiResult<Blob>> {
  const body: Record<string, string | boolean> = {};

  if (filters.module) body["module"] = filters.module;
  if (filters.action) body["action"] = filters.action;
  if (filters.record_id) body["record_id"] = filters.record_id;
  if (filters.date_from) body["date_from"] = filters.date_from;
  if (filters.date_to) body["date_to"] = filters.date_to;

  body["include_raw"] = false;

  return apiFetchBlob("/audit/export", {
    method: "POST",
    body,
  });
}
