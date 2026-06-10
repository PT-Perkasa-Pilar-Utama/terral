import { z } from "@/lib/zod";

export const auditExportRequestSchema = z.object({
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
  include_raw: z.boolean().optional().default(false),
});
export type AuditExportRequest = z.infer<typeof auditExportRequestSchema>;

export const MOCK_REQUEST: AuditExportRequest = {
  date_from: "2026-01-01",
  date_to: "2026-03-30",
  include_raw: false,
};
