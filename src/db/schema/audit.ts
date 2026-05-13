// Append-only audit log. App DB role has INSERT, SELECT only on this table —
// see docs/technical-specs/06-data-model.md §AUDIT_LOGS and
// docs/technical-specs/05-module-definitions.md §5.10.7.
import { pgTable, uuid, varchar, jsonb, index } from "drizzle-orm/pg-core";
import { id, createdAt } from "./_columns";
import { users } from "./master";

export const auditLogs = pgTable(
  "audit_logs",
  {
    id: id(),
    // user_id is nullable on the public QR redeem path (no JWT).
    userId: uuid("user_id").references(() => users.id),
    module: varchar("module", { length: 50 }).notNull(),
    entityType: varchar("entity_type", { length: 50 }).notNull(),
    entityId: uuid("entity_id").notNull(),
    action: varchar("action", { length: 50 }).notNull(),
    beforeState: jsonb("before_state"),
    afterState: jsonb("after_state"),
    ipAddress: varchar("ip_address", { length: 45 }),
    createdAt: createdAt(),
  },
  (t) => ({
    entityIx: index("ix_audit_entity").on(t.entityType, t.entityId, t.createdAt.desc()),
    moduleCreatedIx: index("ix_audit_module_created").on(t.module, t.createdAt.desc()),
  }),
);
