import { z } from "@/lib/zod";
import { workOrderDetailSchema } from "../work-orders.schema";

export const workOrderDetailResponseSchema = z.object({
  success: z.literal(true),
  data: workOrderDetailSchema,
});
export type WorkOrderDetailResponse = z.infer<typeof workOrderDetailResponseSchema>;

export const MOCK_RESPONSE: WorkOrderDetailResponse = {
  success: true,
  data: {
    id: "11112222-3333-4444-5555-666677770017",
    work_order_number: "260110-0017",
    display_number: null,
    status: "ongoing",
    order_date: "2026-01-10",
    order_type: "trucking_material",
    customer_id: "cd1a4e10-2c8b-4a01-9a0d-1d2f00000001",
    material_id: "ab1c4e10-2c8b-4a01-9a0d-1d2f00001001",
    origin_location_id: "d2a4e10f-2c8b-4a01-9a0d-1d2f00002001",
    destination_location_id: "d2a4e10f-2c8b-4a01-9a0d-1d2f00002002",
    vehicle_type: "internal",
    vehicle_id: "e3a4e10f-2c8b-4a01-9a0d-1d2f00003001",
    driver_id: "f4a4e10f-2c8b-4a01-9a0d-1d2f00004001",
    delivery_note_number: "2600018",
    delivery_order_number: "260006",
    has_travel_allowance: true,
    travel_allowance_amount: "500000.00",
    created_at: "2026-01-10T09:15:00+07:00",
    updated_at: null,
    submitted_at: null,
    completed_at: null,
    voucher: {
      id: "44445555-6666-7777-8888-999900000001",
      type: "primary",
      status: "active",
      amount: "500000.00",
    },
  },
};
