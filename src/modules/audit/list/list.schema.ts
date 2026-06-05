import { z } from "@/lib/zod";

export const auditListEntrySchema = z.object({
  id: z.string().uuid(),
  module: z.string(),
  entity_type: z.string(),
  entity_id: z.string().uuid(),
  record_label: z.string().nullable(),
  action: z.string(),
  field_changed: z.string().nullable(),
  field_label: z.string().nullable(),
  old_value: z.string().nullable(),
  new_value: z.string().nullable(),
  user: z
    .object({
      id: z.string().uuid(),
      name: z.string(),
      username: z.string(),
    })
    .nullable(),
  ip_address: z.string().nullable(),
  created_at: z.string(),
});
export type AuditListEntry = z.infer<typeof auditListEntrySchema>;

export const auditListResponseSchema = z.object({
  success: z.literal(true),
  data: z.array(auditListEntrySchema),
  meta: z.object({ page: z.number().int(), limit: z.number().int(), total: z.number().int() }),
});
export type AuditListResponse = z.infer<typeof auditListResponseSchema>;

export const auditListQuerySchema = z.object({
  module: z.enum(["work_orders", "master_data", "auth", "storage", "documents"]).optional(),
  action: z
    .enum([
      "create",
      "update",
      "delete",
      "submit",
      "process",
      "reprint_voucher",
      "redeem_voucher",
      "add_additional_allowance",
      "audit_export",
      "import",
      "login",
      "logout",
      "force_logout",
      "refresh",
    ])
    .optional(),
  record_id: z.string().optional(),
  date_from: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Format tanggal tidak valid (YYYY-MM-DD)")
    .optional(),
  date_to: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Format tanggal tidak valid (YYYY-MM-DD)")
    .optional(),
  user_id: z.string().uuid().optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});
export type AuditListQuery = z.infer<typeof auditListQuerySchema>;
