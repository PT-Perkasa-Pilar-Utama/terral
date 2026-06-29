export function getWorkOrderBackRoute(status?: string | null): string {
  if (status === "done") return "/work-orders/done";
  if (status === "ready_to_process") return "/work-orders/ready-to-process";
  return "/work-orders/ongoing";
}

/**
 * Returns the best display number for a work order.
 * `display_number` (with prefix like TM.INT.260110-0017) is set when status
 * transitions to `done`. Falls back to `work_order_number` for Ongoing/Ready.
 */
export function getSpkDisplayNumber(wo: {
  display_number: string | null;
  work_order_number: string;
}): string {
  return wo.display_number ?? wo.work_order_number;
}
