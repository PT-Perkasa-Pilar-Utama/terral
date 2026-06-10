import { apiFetch } from "@/lib/api-client";
import type { ApiResult } from "@/lib/api-client";
import type { AuditFilters, AuditLog } from "./audit-trail.model";

export type GetAuditLogsParams = AuditFilters & {
  page: number;
  limit: number;
};

export type GetAuditLogsResponse = {
  data: AuditLog[];
  meta: { page: number; limit: number; total: number };
};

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

  return apiFetch<GetAuditLogsResponse>(`/audit?${query.toString()}`);
}

type ExportAuditResponse = {
  export_id: string;
  download_url: string;
  expires_at: string;
  row_count: number;
};

export async function exportAuditLogs(
  filters: AuditFilters,
): Promise<ApiResult<ExportAuditResponse>> {
  const body: Record<string, string | boolean> = {};

  if (filters.module) body["module"] = filters.module;
  if (filters.action) body["action"] = filters.action;
  if (filters.record_id) body["record_id"] = filters.record_id;
  if (filters.date_from) body["date_from"] = filters.date_from;
  if (filters.date_to) body["date_to"] = filters.date_to;

  body["include_raw"] = false;

  return apiFetch<ExportAuditResponse>("/audit/export", {
    method: "POST",
    body,
  });
}
