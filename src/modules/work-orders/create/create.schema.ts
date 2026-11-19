import { z } from "@/lib/zod";
import { successEnvelope } from "@/lib/api-envelope";
import { WORK_ORDER_NUMBER_PATTERN } from "@terral/shared";
import { todayJakarta } from "@/lib/utils";

export const createWorkOrderRequestSchema = z
  .object({
    order_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Format tanggal order harus YYYY-MM-DD"),
    order_type: z.enum(["trucking_material", "trucking_only"]),
    customer_id: z.string().uuid("ID Pelanggan tidak valid"),
    material_id: z.string().uuid("ID Material tidak valid").nullable().optional(),
    origin_location_id: z.string().uuid("ID Lokasi Asal tidak valid"),
    destination_location_id: z.string().uuid("ID Lokasi Tujuan tidak valid"),
    vehicle_type: z.enum(["internal", "external"]),
    vehicle_id: z.string().uuid("ID Kendaraan tidak valid"),
    driver_id: z.string().uuid("ID Sopir tidak valid"),
    delivery_note_number: z.string().min(1, "No. Surat Jalan wajib diisi"),
    delivery_order_number: z.string().nullable().optional(),
    has_travel_allowance: z.boolean(),
  })
  .superRefine((data, ctx) => {
    if (data.order_type === "trucking_material") {
      if (!data.material_id) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["material_id"],
          message: "Material wajib diisi untuk jenis order Trucking + Material",
        });
      }
      if (!data.delivery_order_number || data.delivery_order_number.trim() === "") {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["delivery_order_number"],
          message: "No. DO wajib diisi untuk jenis order Trucking + Material",
        });
      }
    }
  });

export const createWorkOrderApiSchema = createWorkOrderRequestSchema.superRefine((data, ctx) => {
  if (data.order_date !== todayJakarta()) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["order_date"],
      message: "Tanggal SPK harus hari ini",
    });
  }
});

export type CreateWorkOrderRequest = z.infer<typeof createWorkOrderRequestSchema>;

export const createWorkOrderResponseSchema = successEnvelope(
  z.object({
    id: z.string().uuid(),
    work_order_number: z.string().regex(WORK_ORDER_NUMBER_PATTERN),
    display_number: z.string().nullable(),
    status: z.enum(["ongoing", "ready_to_process", "done"]),
    order_date: z.string(),
    order_type: z.enum(["trucking_material", "trucking_only"]),
    travel_allowance_amount: z.number(),
    primary_voucher_id: z.string().uuid().nullable(),
    created_at: z.string(),
  }),
);

export type CreateWorkOrderResponse = z.infer<typeof createWorkOrderResponseSchema>;

export const MOCK_REQUEST: CreateWorkOrderRequest = {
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
};

export const MOCK_RESPONSE: CreateWorkOrderResponse = {
  success: true,
  data: {
    id: "11112222-3333-4444-5555-666677770017",
    work_order_number: "260110-0017",
    display_number: null,
    status: "ongoing",
    order_date: "2026-01-10",
    order_type: "trucking_material",
    travel_allowance_amount: 500000,
    primary_voucher_id: null,
    created_at: "2026-01-10T09:15:00+07:00",
  },
};
