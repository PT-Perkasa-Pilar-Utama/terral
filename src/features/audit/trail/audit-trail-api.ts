import { apiFetchText } from "@/lib/api-client";
import type { ApiResult } from "@/lib/api-client";
import type { AuditFilters, AuditLog, RecordOptionItem } from "./audit-trail.model";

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
  typeof (value as Record<string, unknown>).page === "number" &&
  typeof (value as Record<string, unknown>).limit === "number" &&
  typeof (value as Record<string, unknown>).total === "number";

const isAuditListEnvelope = (
  value: unknown,
): value is { success: true; data: AuditLog[]; meta: AuditMeta } =>
  typeof value === "object" &&
  value !== null &&
  "success" in value &&
  (value as Record<string, unknown>).success === true &&
  "data" in value &&
  Array.isArray((value as Record<string, unknown>).data) &&
  "meta" in value &&
  isAuditMeta((value as Record<string, unknown>).meta);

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

  try {
    const res = await fetch("/api/v1/audit/export", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      let code = "EXPORT_FAILED";
      let message = "Gagal mengekspor data audit";

      try {
        const err = (await res.json()) as Record<string, unknown>;
        if (typeof err.code === "string") code = err.code;
        if (typeof err.message === "string") message = err.message;
      } catch {}

      return { ok: false, error: { code, message }, status: res.status };
    }

    const blob = await res.blob();
    return { ok: true, data: blob };
  } catch {
    return {
      ok: false,
      error: { code: "NETWORK_ERROR", message: "Koneksi gagal saat mengekspor data" },
      status: 0,
    };
  }
}

export async function getRecordOptions(q: string): Promise<ApiResult<RecordOptionItem[]>> {
  const query = new URLSearchParams();
  if (q) query.set("q", q);
  query.set("limit", "20");

  const res = await apiFetchText(`/audit/record-options?${query.toString()}`);
  if (!res.ok) return res;

  let payload: unknown;
  try {
    payload = JSON.parse(res.data);
  } catch {
    payload = null;
  }

  const isEnvelope = (
    v: unknown,
  ): v is {
    success: true;
    data: Array<{ record_id: string; work_order_number: string; display_number: string | null }>;
  } =>
    typeof v === "object" &&
    v !== null &&
    "success" in v &&
    (v as Record<string, unknown>).success === true &&
    "data" in v &&
    Array.isArray((v as Record<string, unknown>).data);

  if (isEnvelope(payload)) {
    const items: RecordOptionItem[] = payload.data.map((row) => ({
      id: row.record_id,
      name: row.display_number ?? row.work_order_number,
    }));
    return { ok: true, data: items };
  }

  return {
    ok: false,
    error: { code: "MALFORMED_RESPONSE", message: "Respons server tidak valid" },
    status: 200,
  };
}
