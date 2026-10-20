import { auditLogs } from "@/db/schema/audit";
import type { db } from "@/db/client";

type DrizzleClient = Pick<typeof db, "insert">;

export type AuditLogInput = {
  userId: string | null;
  module: "work_orders" | "auth" | "documents" | "master_data" | "audit" | "storage" | "reporting";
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
    | "regenerate_voucher"
    | "add_additional_allowance"
    | "audit_export"
    | "report_export"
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
  async log(tx: DrizzleClient, input: AuditLogInput): Promise<void> {
    await tx.insert(auditLogs).values({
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
