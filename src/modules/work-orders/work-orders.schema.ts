// Module-root entity schemas for work-orders. Endpoint schemas compose on
// top of these (CODING_STANDARD §5.1). Aligned with
// docs/technical-specs/06-data-model.md §WORK_ORDERS and §VOUCHERS.
import { z } from "@/lib/zod";
import { WORK_ORDER_NUMBER_PATTERN } from "@terral/shared";

const isoTimestamp = z.string();
const isoDate = z.string();
const numericString = z.string(); // numeric(15,2) and friends serialize as strings

// Embedded references rendered in list/detail responses.
export const customerRefSchema = z.object({
  id: z.string().uuid(),
  code: z.string(),
  name: z.string(),
});
export const vehicleRefSchema = z.object({
  id: z.string().uuid(),
  plate_number: z.string(),
});
export const driverRefSchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
});

export const workOrderListItemSchema = z.object({
  id: z.string().uuid(),
  work_order_number: z.string().regex(WORK_ORDER_NUMBER_PATTERN),
  display_number: z.string().nullable(),
  delivery_note_number: z.string(),
  delivery_order_number: z.string().nullable(),
  customer: customerRefSchema,
  order_type: z.enum(["trucking_material", "trucking_only"]),
  vehicle_type: z.enum(["internal", "external"]),
  order_date: isoDate,
  completion_date: isoDate.nullable(),
  material: z
    .object({
      id: z.string().uuid(),
      name: z.string(),
    })
    .nullable(),
  plate_number: z.string(),
  status: z.enum(["ongoing", "ready_to_process", "done"]),
  travel_allowance_amount: z.number().int(),
  additional_travel_allowance_amount: z.number().int(),
  primary_voucher_status: z.enum(["active", "invalidated", "redeemed"]).nullable(),
  additional_voucher_status: z.enum(["active", "invalidated", "redeemed"]).nullable(),
  created_at: isoTimestamp,
  updated_at: isoTimestamp.nullable(),
});
export type WorkOrderListItem = z.infer<typeof workOrderListItemSchema>;

export const voucherEmbedSchema = z.object({
  id: z.string().uuid(),
  type: z.enum(["primary", "additional"]),
  status: z.enum(["active", "invalidated", "redeemed"]),
  amount: numericString,
});
export type VoucherEmbed = z.infer<typeof voucherEmbedSchema>;

export const workOrderDetailSchema = z.object({
  id: z.string().uuid(),
  work_order_number: z.string().regex(WORK_ORDER_NUMBER_PATTERN),
  display_number: z.string().nullable(),
  status: z.enum(["ongoing", "ready_to_process", "done"]),
  order_date: isoDate,
  order_type: z.enum(["trucking_material", "trucking_only"]),
  customer_id: z.string().uuid(),
  material_id: z.string().uuid().nullable(),
  origin_location_id: z.string().uuid(),
  destination_location_id: z.string().uuid(),
  vehicle_type: z.enum(["internal", "external"]),
  vehicle_id: z.string().uuid(),
  driver_id: z.string().uuid(),
  delivery_note_number: z.string(),
  delivery_order_number: z.string().nullable(),
  has_travel_allowance: z.boolean(),
  travel_allowance_amount: numericString,
  created_at: isoTimestamp,
  updated_at: isoTimestamp.nullable(),
  submitted_at: isoTimestamp.nullable(),
  completed_at: isoTimestamp.nullable(),
  voucher: voucherEmbedSchema,
});
export type WorkOrderDetail = z.infer<typeof workOrderDetailSchema>;

// PATCH body shape — all fields optional, none required to be present.
export const workOrderPatchSchema = workOrderDetailSchema
  .pick({
    order_date: true,
    order_type: true,
    customer_id: true,
    material_id: true,
    origin_location_id: true,
    destination_location_id: true,
    vehicle_type: true,
    vehicle_id: true,
    driver_id: true,
    delivery_note_number: true,
    delivery_order_number: true,
    has_travel_allowance: true,
  })
  .partial();
export type WorkOrderPatch = z.infer<typeof workOrderPatchSchema>;

export const workOrderAttachmentSchema = z.object({
  id: z.string().uuid(),
  category: z.enum([
    "surat_jalan_perusahaan",
    "surat_jalan_asal",
    "surat_penjualan_asal",
    "surat_penerimaan_tujuan",
    "others",
  ]),
  original_name: z.string(),
  mime_type: z.string(),
  size_bytes: z.number().int().nonnegative(),
  presigned_url: z.string(),
  uploaded_at: isoTimestamp,
});
export type WorkOrderAttachment = z.infer<typeof workOrderAttachmentSchema>;

export const workOrderAttachmentUploadedSchema = z.object({
  id: z.string().uuid(),
  category: z.enum([
    "surat_jalan_perusahaan",
    "surat_jalan_asal",
    "surat_penjualan_asal",
    "surat_penerimaan_tujuan",
    "others",
  ]),
  original_name: z.string(),
  stored_key: z.string(),
  is_current: z.literal(true),
  version: z.number().int().positive(),
});
export type WorkOrderAttachmentUploaded = z.infer<typeof workOrderAttachmentUploadedSchema>;
