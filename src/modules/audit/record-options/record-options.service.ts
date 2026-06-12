import { findRecordOptions } from "../audit.repository";
import type { AuditRecordOptionsQuery, AuditRecordOptionsResponse } from "./record-options.schema";

export async function recordOptionsService(
  query: AuditRecordOptionsQuery,
): Promise<AuditRecordOptionsResponse> {
  const rows = await findRecordOptions(query);

  const formattedData = rows.map((r) => ({
    record_id: r.displayNumber ?? r.workOrderNumber,
    work_order_number: r.workOrderNumber,
    display_number: r.displayNumber,
    change_count: r.changeCount,
    last_changed_at: r.lastChangedAt.toISOString(),
  }));

  return {
    success: true,
    data: formattedData,
    meta: {
      limit: query.limit,
      total: formattedData.length,
    },
  };
}
