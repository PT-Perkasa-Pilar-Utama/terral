// Module-root entity schemas for audit. See
// docs/technical-specs/06-data-model.md §AUDIT_LOGS.
import { z } from "@/lib/zod";

export const auditEntrySchema = z.object({
  id: z.string().uuid(),
  user: z.object({ id: z.string().uuid(), username: z.string() }),
  module: z.string(),
  entity_type: z.string(),
  entity_id: z.string().uuid(),
  action: z.enum([
    "create",
    "update",
    "delete",
    "submit",
    "process",
    "reprint_voucher",
    "redeem_voucher",
    "regenerate_voucher",
    "add_additional_allowance",
    "audit_export",
    "import",
    "login",
    "logout",
    "force_logout",
  ]),
  before_state: z.record(z.string(), z.unknown()).nullable(),
  after_state: z.record(z.string(), z.unknown()).nullable(),
  ip_address: z.string().nullable(),
  created_at: z.string(),
});
export type AuditEntry = z.infer<typeof auditEntrySchema>;
