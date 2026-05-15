import { auditLogs } from "@/db/schema/audit";

export type AuditLogInput = {
  userId: string | null;
  module: "work_orders" | "auth" | "documents" | "master_data" | "audit" | "storage";
  entityType: string;
  entityId: string;
  action:
    | "create"
    | "update"
    | "delete"
    | "submit"
    | "process"
    | "reprint_voucher"
    | "redeem_voucher"
    | "add_additional_allowance"
    | "audit_export"
    | "import"
    | "login"
    | "logout"
    | "force_logout"
    | "refresh";

  beforeState: Record<string, unknown> | null;
  afterState: Record<string, unknown> | null;
  ipAddress: string | null;
};

export const auditService = {
  /**
   * Log an audit entry. Accepts either the main db client or a transaction client.
   */
  /**
   * Log an audit entry. Accepts either the main db client or a transaction client.
   */
  async log(tx: unknown, input: AuditLogInput): Promise<void> {
    // We cast to any here because Drizzle's transaction types are structurally
    // complex to unify. The cast is safe as we only call .insert() which both
    // the main client and transaction clients support.
    // oxlint-disable-next-line typescript/no-explicit-any
    await (tx as any).insert(auditLogs).values({
      userId: input.userId,
      module: input.module,
      entityType: input.entityType,
      entityId: input.entityId,
      action: input.action,
      beforeState: input.beforeState,
      afterState: input.afterState,
      ipAddress: input.ipAddress,
    });
  },
};
