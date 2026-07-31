import { z } from "@/lib/zod";
import { workOrderDetailSchema } from "../work-orders.schema";

export const workOrderDetailResponseSchema = z.object({
  success: z.literal(true),
  data: workOrderDetailSchema,
});
export type WorkOrderDetailResponse = z.infer<typeof workOrderDetailResponseSchema>;

export const workOrderDetailParamsSchema = z.object({
  id: z.string().uuid(),
});
