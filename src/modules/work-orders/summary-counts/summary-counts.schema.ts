import { z } from "@/lib/zod";
import { successEnvelope } from "@/lib/api-envelope";

export const workOrderSummaryCountsDataSchema = z.object({
  ongoing: z.number().int().nonnegative(),
  ready_to_process: z.number().int().nonnegative(),
});

export type WorkOrderSummaryCountsData = z.infer<typeof workOrderSummaryCountsDataSchema>;

export const workOrderSummaryCountsResponseSchema = successEnvelope(
  workOrderSummaryCountsDataSchema,
);

export type WorkOrderSummaryCountsResponse = z.infer<typeof workOrderSummaryCountsResponseSchema>;
