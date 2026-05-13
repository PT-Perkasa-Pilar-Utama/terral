import { z } from "@/lib/zod";

export const workOrderPrintResponseSchema = z.object({
  success: z.literal(true),
  data: z.object({ html: z.string() }),
});
export type WorkOrderPrintResponse = z.infer<typeof workOrderPrintResponseSchema>;

export const MOCK_RESPONSE: WorkOrderPrintResponse = {
  success: true,
  data: {
    html: "<html><body><h1>SPK 260110-0017</h1><p>Two-copy layout (mock)</p></body></html>",
  },
};
