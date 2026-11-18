// Module-root entity schemas for work-orders. Endpoint schemas compose on
// top of these (CODING_STANDARD §5.1). Aligned with
// docs/technical-specs/06-data-model.md §WORK_ORDERS and §VOUCHERS.
import { z } from "@/lib/zod";
import { WORK_ORDER_NUMBER_PATTERN } from "@terral/shared";

const isoTimestamp = z.string();
const isoDate = z.string();
const _numericString = z.string(); // numeric(15,2) and friends serialize as strings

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
  primary_voucher_id: z.string().uuid().nullable().optional(),
  additional_voucher_id: z.string().uuid().nullable().optional(),
  created_at: isoTimestamp,
  updated_at: isoTimestamp.nullable(),
  submitted_at: isoTimestamp.nullable(),
  completed_at: isoTimestamp.nullable(),
});
export type WorkOrderListItem = z.infer<typeof workOrderListItemSchema>;

export const locationRefSchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
});

export const primaryVoucherEmbedSchema = z.object({
  id: z.string().uuid(),
  status: z.enum(["active", "invalidated", "redeemed"]),
  reprint_count: z.number().int().nonnegative(),
  issued_at: isoTimestamp,
  redeemed_at: isoTimestamp.nullable(),
});

export const additionalVoucherEmbedSchema = z.object({
  id: z.string().uuid(),
  status: z.enum(["active", "invalidated", "redeemed"]),
  amount: z.number().int().nonnegative(),
  issued_at: isoTimestamp,
  redeemed_at: isoTimestamp.nullable(),
});

export const volumeEmbedSchema = z.object({
  volume_unit: z.string(),
  density_tons: z.number(),
  density_m3: z.number(),
  loading_volume_tons: z.number(),
  unloading_volume_tons: z.number(),
  loading_volume_m3: z.number(),
  unloading_volume_m3: z.number(),
  volume_difference_tons: z.number(),
  volume_difference_m3: z.number(),
});

export const attachmentEmbedSchema = z.object({
  id: z.string().uuid(),
  category: z.enum([
    "surat_jalan_perusahaan",
    "surat_jalan_asal",
    "surat_penjualan_asal",
    "surat_penerimaan_tujuan",
    "others",
  ]),
  original_name: z.string(),
  version: z.number().int().positive(),
  uploaded_at: isoTimestamp,
  download_url: z.string(),
});

export const voucherRedemptionSchema = z.object({
  id: z.string().uuid(),
  type: z.enum(["primary", "additional"]),
  voucher_number: z.string(),
  amount: z.number().int().nonnegative(),
  reprint_count: z.number().int().nonnegative(),
  issued_at: isoTimestamp,
  status: z.enum(["active", "invalidated", "redeemed"]),
  redeemed_at: isoTimestamp.nullable(),
  received_by_name: z.string(),
  redeemed_by_name: z.string().nullable(),
});

export const workOrderDetailSchema = z.object({
  id: z.string().uuid(),
  work_order_number: z.string().regex(WORK_ORDER_NUMBER_PATTERN),
  display_number: z.string().nullable(),
  status: z.enum(["ongoing", "ready_to_process", "done"]),
  order_date: isoDate,
  order_type: z.enum(["trucking_material", "trucking_only"]),
  customer: customerRefSchema,
  material: customerRefSchema.nullable(),
  origin_location: locationRefSchema,
  destination_location: locationRefSchema,
  vehicle_type: z.enum(["internal", "external"]),
  vehicle: vehicleRefSchema,
  driver: driverRefSchema,
  delivery_note_number: z.string(),
  delivery_order_number: z.string().nullable(),
  has_travel_allowance: z.boolean(),
  travel_allowance_amount: z.number().int().nonnegative(),
  additional_travel_allowance_amount: z.number().int().nonnegative(),
  total_travel_allowance_amount: z.number().int().nonnegative(),
  primary_voucher: primaryVoucherEmbedSchema.nullable(),
  additional_voucher: additionalVoucherEmbedSchema.nullable(),
  volume: volumeEmbedSchema.nullable(),
  attachments: z.array(attachmentEmbedSchema),
  voucher_redemptions: z.array(voucherRedemptionSchema),
  total_vouchers_count: z.number().int().nonnegative(),
  total_redemptions_count: z.number().int().nonnegative(),
  total_redeemed_amount: z.number().int().nonnegative(),
  created_at: isoTimestamp,
  updated_at: isoTimestamp.nullable(),
  submitted_at: isoTimestamp.nullable(),
  completed_at: isoTimestamp.nullable(),
});
export type WorkOrderDetail = z.infer<typeof workOrderDetailSchema>;

// PATCH body shape — all fields optional, none required to be present.
export const workOrderPatchSchema = z
  .object({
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
    travel_allowance_amount: z.number().int().nonnegative(),
    additional_travel_allowance_amount: z.number().int().nonnegative(),
    volume: z.object({
      volume_unit: z.enum(["ton", "m3"]),
      density_tons: z.number().positive(),
      density_m3: z.number().positive(),
      loading_volume_tons: z.number().positive(),
      unloading_volume_tons: z.number().positive(),
    }),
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
  download_url: z.string(),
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
  version: z.number().int().positive(),
  uploaded_at: isoTimestamp,
});
export type WorkOrderAttachmentUploaded = z.infer<typeof workOrderAttachmentUploadedSchema>;
