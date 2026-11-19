import { db } from "@/db/client";
import { workOrders } from "@/db/schema";
import { inArray, count } from "drizzle-orm";
import type { QueryClient } from "./types";

export type WorkOrderSummaryCounts = {
  ongoing: number;
  ready_to_process: number;
};

/**
 * Aggregate COUNT query per status ('ongoing', 'ready_to_process')
 * for the sidebar quantity badge.
 */
export async function getWorkOrderSummaryCounts(tx?: QueryClient): Promise<WorkOrderSummaryCounts> {
  const client = tx ?? db;

  const rows = await client
    .select({
      status: workOrders.status,
      count: count(),
    })
    .from(workOrders)
    .where(inArray(workOrders.status, ["ongoing", "ready_to_process"]))
    .groupBy(workOrders.status);

  const result: WorkOrderSummaryCounts = {
    ongoing: 0,
    ready_to_process: 0,
  };

  for (const row of rows) {
    if (row.status === "ongoing") {
      result.ongoing = Number(row.count);
    } else if (row.status === "ready_to_process") {
      result.ready_to_process = Number(row.count);
    }
  }

  return result;
}
