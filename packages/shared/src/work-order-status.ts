import { z } from "zod";

export const workOrderStatusSchema = z.enum(["ongoing", "ready_to_process", "done"]);
export type WorkOrderStatus = z.infer<typeof workOrderStatusSchema>;
