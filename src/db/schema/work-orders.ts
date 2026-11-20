// Work-order tables: SPK itself, volume row (Section II), attachments
// (Section III), vouchers, voucher redemptions, and the Postgres fallback
// counter for the daily YYMMDD-XXXX sequence.
//
// Source of truth: docs/technical-specs/06-data-model.md §6.2.
import {
  pgTable,
  uuid,
  varchar,
  boolean,
  timestamp,
  date,
  numeric,
  integer,
  bigint,
  uniqueIndex,
  index,
  primaryKey,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { id, createdAt, updatedAt } from "./_columns";
import { customers, materials, locations, vehicles, drivers, users } from "./master";

// WORK_ORDERS — UI label: "SPK".
export const workOrders = pgTable(
  "work_orders",
  {
    id: id(),
    workOrderNumber: varchar("work_order_number", { length: 20 }).notNull(),
    displayNumber: varchar("display_number", { length: 40 }),
    orderDate: date("order_date").notNull(),
    orderType: varchar("order_type", { length: 30 })
      .$type<"trucking_material" | "trucking_only">()
      .notNull(),
    customerId: uuid("customer_id")
      .notNull()
      .references(() => customers.id),
    materialId: uuid("material_id").references(() => materials.id),
    originLocationId: uuid("origin_location_id")
      .notNull()
      .references(() => locations.id),
    destinationLocationId: uuid("destination_location_id")
      .notNull()
      .references(() => locations.id),
    vehicleType: varchar("vehicle_type", { length: 20 }).$type<"internal" | "external">().notNull(),
    vehicleId: uuid("vehicle_id")
      .notNull()
      .references(() => vehicles.id),
    driverId: uuid("driver_id")
      .notNull()
      .references(() => drivers.id),
    deliveryNoteNumber: varchar("delivery_note_number", { length: 50 }).notNull(),
    deliveryOrderNumber: varchar("delivery_order_number", { length: 50 }),
    hasTravelAllowance: boolean("has_travel_allowance").notNull().default(false),
    travelAllowanceAmount: numeric("travel_allowance_amount", { precision: 15, scale: 2 })
      .notNull()
      .default("0"),
    status: varchar("status", { length: 20 })
      .$type<"ongoing" | "ready_to_process" | "done">()
      .notNull()
      .default("ongoing"),
    createdBy: uuid("created_by")
      .notNull()
      .references(() => users.id),
    updatedBy: uuid("updated_by")
      .notNull()
      .references(() => users.id),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
    submittedAt: timestamp("submitted_at", { withTimezone: true }),
    completedAt: timestamp("completed_at", { withTimezone: true }),
    orderDateSetAt: timestamp("order_date_set_at", { withTimezone: true }),
  },
  (t) => ({
    workOrderNumberUx: uniqueIndex("ux_work_orders_number").on(t.workOrderNumber),
    deliveryNoteUx: uniqueIndex("ux_work_orders_delivery_note").on(t.deliveryNoteNumber),
    deliveryOrderUx: uniqueIndex("ux_work_orders_delivery_order")
      .on(t.deliveryOrderNumber)
      .where(sql`${t.deliveryOrderNumber} IS NOT NULL`),
    statusCreatedIx: index("ix_work_orders_status_created_at").on(t.status, t.createdAt.desc()),
    statusOrderDateIx: index("ix_work_orders_status_order_date").on(t.status, t.orderDate),
    workOrderNumberTrgmIx: index("ix_work_orders_work_order_number_trgm").using(
      "gin",
      t.workOrderNumber.op("gin_trgm_ops"),
    ),
    displayNumberTrgmIx: index("ix_work_orders_display_number_trgm").using(
      "gin",
      t.displayNumber.op("gin_trgm_ops"),
    ),
    deliveryNoteNumberTrgmIx: index("ix_work_orders_delivery_note_number_trgm").using(
      "gin",
      t.deliveryNoteNumber.op("gin_trgm_ops"),
    ),
    deliveryOrderNumberTrgmIx: index("ix_work_orders_delivery_order_number_trgm").using(
      "gin",
      t.deliveryOrderNumber.op("gin_trgm_ops"),
    ),
  }),
);

// WORK_ORDER_VOLUMES — Section II "Detail SPK 2". One row per work order.
export const workOrderVolumes = pgTable(
  "work_order_volumes",
  {
    id: id(),
    workOrderId: uuid("work_order_id")
      .notNull()
      .references(() => workOrders.id, { onDelete: "cascade" }),
    volumeUnit: varchar("volume_unit", { length: 10 }).notNull(),
    densityTons: numeric("density_tons", { precision: 6, scale: 3 }).notNull(),
    densityM3: numeric("density_m3", { precision: 6, scale: 3 }).notNull(),
    loadingVolumeTons: numeric("loading_volume_tons", { precision: 10, scale: 3 }).notNull(),
    unloadingVolumeTons: numeric("unloading_volume_tons", {
      precision: 10,
      scale: 3,
    }).notNull(),
    loadingVolumeM3: numeric("loading_volume_m3", { precision: 10, scale: 3 }).notNull(),
    unloadingVolumeM3: numeric("unloading_volume_m3", { precision: 10, scale: 3 }).notNull(),
    volumeDifferenceTons: numeric("volume_difference_tons", {
      precision: 10,
      scale: 3,
    }).notNull(),
    volumeDifferenceM3: numeric("volume_difference_m3", {
      precision: 10,
      scale: 3,
    }).notNull(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => ({
    workOrderUx: uniqueIndex("ux_work_order_volumes_work_order_id").on(t.workOrderId),
  }),
);

// WORK_ORDER_ATTACHMENTS — Section III "Lampiran SPK".
export const workOrderAttachments = pgTable(
  "work_order_attachments",
  {
    id: id(),
    workOrderId: uuid("work_order_id")
      .notNull()
      .references(() => workOrders.id, { onDelete: "cascade" }),
    category: varchar("category", { length: 50 }).notNull(),
    originalName: varchar("original_name", { length: 255 }).notNull(),
    storedKey: varchar("stored_key", { length: 500 }).notNull(),
    mimeType: varchar("mime_type", { length: 127 }).notNull(),
    sizeBytes: bigint("size_bytes", { mode: "number" }).notNull(),
    isCurrent: boolean("is_current").notNull().default(true),
    version: integer("version").notNull().default(1),
    uploadedBy: uuid("uploaded_by")
      .notNull()
      .references(() => users.id),
    uploadedAt: timestamp("uploaded_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({
    currentIx: index("ix_work_order_attachments_current")
      .on(t.workOrderId, t.category, t.isCurrent)
      .where(sql`${t.isCurrent} = true`),
  }),
);

// VOUCHERS — UI label: "Voucher Uang Jalan".
// At most one `active` row per (work_order_id, type).
export const vouchers = pgTable(
  "vouchers",
  {
    id: id(),
    workOrderId: uuid("work_order_id")
      .notNull()
      .references(() => workOrders.id, { onDelete: "cascade" }),
    type: varchar("type", { length: 20 }).$type<"primary" | "additional">().notNull(),
    amount: numeric("amount", { precision: 15, scale: 2 }).notNull(),
    qrToken: varchar("qr_token", { length: 255 }).notNull(),
    status: varchar("status", { length: 20 })
      .$type<"active" | "invalidated" | "redeemed">()
      .notNull()
      .default("active"),
    reprintCount: integer("reprint_count").notNull().default(0),
    driverId: uuid("driver_id").references(() => drivers.id),
    issuedBy: uuid("issued_by")
      .notNull()
      .references(() => users.id),
    issuedAt: timestamp("issued_at", { withTimezone: true }).notNull().defaultNow(),
    invalidatedAt: timestamp("invalidated_at", { withTimezone: true }),
    redeemedAt: timestamp("redeemed_at", { withTimezone: true }),
  },
  (t) => ({
    activePerTypeUx: uniqueIndex("ux_vouchers_active_per_type")
      .on(t.workOrderId, t.type)
      .where(sql`${t.status} = 'active'`),
  }),
);

// VOUCHER_REDEMPTIONS — append-only.
export const voucherRedemptions = pgTable("voucher_redemptions", {
  id: id(),
  voucherId: uuid("voucher_id")
    .notNull()
    .references(() => vouchers.id),
  workOrderId: uuid("work_order_id")
    .notNull()
    .references(() => workOrders.id),
  qrTokenUsed: varchar("qr_token_used", { length: 255 }).notNull(),
  redeemedBy: uuid("redeemed_by").references(() => users.id),
  redeemedAt: timestamp("redeemed_at", { withTimezone: true }).notNull().defaultNow(),
  sourceIp: varchar("source_ip", { length: 45 }),
});

// WORK_ORDER_DAILY_COUNTERS — Postgres fallback for the Redis daily counter.
export const workOrderDailyCounters = pgTable(
  "work_order_daily_counters",
  {
    counterDate: date("counter_date").notNull(),
    nextNumber: integer("next_number").notNull(),
  },
  (t) => ({
    pk: primaryKey({ columns: [t.counterDate] }),
  }),
);
