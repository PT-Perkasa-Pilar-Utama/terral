export function getWorkOrderBackRoute(status?: string | null): string {
  if (status === "done") return "/work-orders/done";
  if (status === "ready_to_process") return "/work-orders/ready-to-process";
  return "/work-orders/ongoing";
}

export function getSpkDisplayNumber(wo: {
  display_number: string | null;
  work_order_number: string;
}): string {
  return wo.display_number ?? wo.work_order_number;
}
