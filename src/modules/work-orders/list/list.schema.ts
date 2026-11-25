import { z } from "@/lib/zod";
import { workOrderListItemSchema } from "../work-orders.schema";

export const WORK_ORDER_SEARCH_COLUMNS = [
  "work_order_number",
  "delivery_note_number",
  "customer_name",
  "plate_number",
  "driver_name",
  "destination_location",
] as const;
export type WorkOrderSearchColumn = (typeof WORK_ORDER_SEARCH_COLUMNS)[number];

export const workOrderListResponseSchema = z.object({
  success: z.literal(true),
  data: z.array(workOrderListItemSchema),
  meta: z.object({
    page: z.number().int(),
    limit: z.number().int(),
    total: z.number().int(),
  }),
});
export type WorkOrderListResponse = z.infer<typeof workOrderListResponseSchema>;

export const workOrderListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  sort: z.enum(["work_order_number", "order_date", "submitted_at", "completed_at"]).optional(),
  order: z.enum(["asc", "desc"]).optional(),
  status: z.enum(["ongoing", "ready_to_process", "done"]).optional(),
  q: z.string().optional(),
  searchColumns: z
    .array(
      z.enum([
        "work_order_number",
        "delivery_note_number",
        "customer_name",
        "plate_number",
        "driver_name",
        "destination_location",
      ]),
    )
    .optional(),
  customer_id: z.string().uuid().optional(),
  order_date_from: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Format tanggal tidak valid (YYYY-MM-DD)")
    .optional(),
  order_date_to: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Format tanggal tidak valid (YYYY-MM-DD)")
    .optional(),
  submitted_from: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Format tanggal tidak valid (YYYY-MM-DD)")
    .optional(),
  submitted_to: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Format tanggal tidak valid (YYYY-MM-DD)")
    .optional(),
  completed_from: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Format tanggal tidak valid (YYYY-MM-DD)")
    .optional(),
  completed_to: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Format tanggal tidak valid (YYYY-MM-DD)")
    .optional(),
});
export type WorkOrderListQuery = z.infer<typeof workOrderListQuerySchema>;

export const MOCK_RESPONSE: WorkOrderListResponse = {
  success: true,
  data: [
    {
      id: "11112222-3333-4444-5555-666677770017",
      work_order_number: "260110-0017",
      display_number: null,
      delivery_note_number: "2600018",
      delivery_order_number: "260006",
      customer: {
        id: "cd1a4e10-2c8b-4a01-9a0d-1d2f00000001",
        code: "PBI",
        name: "PT Pembangunan Berkah Indonesia",
      },
      driver: {
        id: "11112222-3333-4444-5555-666677770019",
        name: "Budi Santoso",
      },
      destination_location: {
        id: "11112222-3333-4444-5555-666677770020",
        name: "Cianjur",
      },
      vehicle_type: "internal",
      order_date: "2026-01-10T09:15:00+07:00",
      material: {
        id: "11112222-3333-4444-5555-666677770018",
        name: "Screening Item B",
      },
      plate_number: "B 9898 AKK",
      status: "ongoing",
      travel_allowance_amount: 500000,
      additional_travel_allowance_amount: 0,
      primary_voucher_status: "active",
      additional_voucher_status: null,
      primary_voucher_id: "44445555-6666-7777-8888-999900000017",
      additional_voucher_id: null,
      created_at: "2026-01-10T09:15:00+07:00",
      updated_at: null,
      submitted_at: null,
      completed_at: null,
    },
  ],
  meta: {
    page: 1,
    limit: 20,
    total: 1,
  },
};
