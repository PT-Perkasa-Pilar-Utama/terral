import { getWorkOrderSummaryCounts } from "../work-orders.repository";
import type { WorkOrderSummaryCounts } from "../work-orders-repository-impl/work-order-summary-counts.queries";

/**
 * Service to retrieve aggregate counts of work orders by status
 * (ongoing and ready_to_process) for the sidebar badge.
 */
export async function summaryCountsService(): Promise<WorkOrderSummaryCounts> {
  return await getWorkOrderSummaryCounts();
}
