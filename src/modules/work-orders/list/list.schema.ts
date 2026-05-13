import { z } from "@/lib/zod";
import { workOrderListItemSchema } from "../work-orders.schema";

export const workOrderListResponseSchema = z.object({
  success: z.literal(true),
  data: z.array(workOrderListItemSchema),
  meta: z.object({ page: z.number().int(), limit: z.number().int(), total: z.number().int() }),
});
export type WorkOrderListResponse = z.infer<typeof workOrderListResponseSchema>;

export const MOCK_RESPONSE: WorkOrderListResponse = {
  success: true,
  data: [
    {
      id: "11112222-3333-4444-5555-666677770017",
      work_order_number: "260110-0017",
      display_number: null,
      status: "ongoing",
      order_date: "2026-01-10",
      order_type: "trucking_material",
      customer: {
        id: "cd1a4e10-2c8b-4a01-9a0d-1d2f00000001",
        code: "PBI",
        name: "PT Pembangunan Berkah Indonesia",
      },
      delivery_note_number: "2600018",
      delivery_order_number: "260006",
      vehicle: {
        id: "e3a4e10f-2c8b-4a01-9a0d-1d2f00003001",
        plate_number: "B 9898 AKK",
      },
      driver: {
        id: "f4a4e10f-2c8b-4a01-9a0d-1d2f00004001",
        name: "Yusuf",
      },
      created_at: "2026-01-10T09:15:00+07:00",
      updated_at: null,
    },
  ],
  meta: {
    page: 1,
    limit: 20,
    total: 1,
  },
};
