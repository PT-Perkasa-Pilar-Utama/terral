// Master-data tables. UI labels are documented in docs/GLOSSARY.md.
//
// Source of truth: docs/technical-specs/06-data-model.md §6.2.
import {
  pgTable,
  uuid,
  varchar,
  boolean,
  numeric,
  uniqueIndex,
  index,
  integer,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { id, createdAt, updatedAt } from "./_columns";

// USERS — role values: fieldman_1 | fieldman_2 | super_admin.
export const users = pgTable(
  "users",
  {
    id: id(),
    name: varchar("name", { length: 255 }).notNull(),
    username: varchar("username", { length: 100 }).notNull(),
    passwordHash: varchar("password_hash", { length: 255 }).notNull(),
    role: varchar("role", { length: 50 }).notNull(),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => ({
    usernameUx: uniqueIndex("ux_users_username").on(t.username),
  }),
);

// SUPPLIERS — UI label: "Pemasok".
export const suppliers = pgTable(
  "suppliers",
  {
    id: id(),
    code: varchar("code", { length: 20 }).notNull(),
    name: varchar("name", { length: 255 }).notNull(),
    inisial: varchar("inisial", { length: 50 }).notNull().default(""),
    categoryId: uuid("category_id")
      .notNull()
      .references(() => categories.id),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => ({
    codeUx: uniqueIndex("ux_suppliers_code").on(t.code),
    nameUx: uniqueIndex("ux_suppliers_name").on(t.name),
  }),
);

// CATEGORIES — UI label: "Manajemen Kategori". Generic category value lists
// shared across master-data resources. type: supplier | customer | material |
// vehicle | unit. suppliers / customers / materials reference it via
// category_id; services resolve the category name to id on write.
export const categories = pgTable(
  "categories",
  {
    id: id(),
    type: varchar("type", { length: 20 }).notNull(),
    name: varchar("name", { length: 50 }).notNull(),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => ({
    typeNameUx: uniqueIndex("ux_categories_type_name").on(t.type, t.name),
  }),
);

// CUSTOMERS — UI label: "Pelanggan".
export const customers = pgTable(
  "customers",
  {
    id: id(),
    code: varchar("code", { length: 20 }).notNull(),
    name: varchar("name", { length: 255 }).notNull(),
    inisial: varchar("inisial", { length: 50 }).notNull().default(""),
    categoryId: uuid("category_id")
      .notNull()
      .references(() => categories.id),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => ({
    codeUx: uniqueIndex("ux_customers_code").on(t.code),
    nameTrgmIx: index("ix_customers_name_trgm").using("gin", t.name.op("gin_trgm_ops")),
  }),
);

// MATERIALS — UI label: "Material". default_unit is "ton" or "m3".
export const materials = pgTable(
  "materials",
  {
    id: id(),
    code: varchar("code", { length: 20 }).notNull(),
    name: varchar("name", { length: 255 }).notNull(),
    categoryId: uuid("category_id")
      .notNull()
      .references(() => categories.id),
    defaultUnit: varchar("default_unit", { length: 10 }).notNull(),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => ({
    codeUx: uniqueIndex("ux_materials_code").on(t.code),
  }),
);

// LOCATIONS — UI label: "Lokasi". type values: origin | destination | bidirectional.
export const locations = pgTable(
  "locations",
  {
    id: id(),
    code: varchar("code", { length: 20 }).notNull(),
    name: varchar("name", { length: 255 }).notNull(),
    type: varchar("type", { length: 20 }).notNull(),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => ({
    codeUx: uniqueIndex("ux_locations_code").on(t.code),
    nameUx: uniqueIndex("ux_locations_name").on(t.name),
    nameTrgmIx: index("ix_locations_name_trgm").using("gin", t.name.op("gin_trgm_ops")),
  }),
);

// VEHICLES — UI label: "Kendaraan". vehicle_type values: internal | external.
export const vehicles = pgTable(
  "vehicles",
  {
    id: id(),
    plateNumber: varchar("plate_number", { length: 20 }).notNull(),
    vehicleType: varchar("vehicle_type", { length: 20 }).$type<"internal" | "external">().notNull(),
    vehicleCategoryId: uuid("vehicle_category_id")
      .notNull()
      .references(() => categories.id),
    length: integer("length"),
    width: integer("width"),
    height: integer("height"),
    volume: numeric("volume", { precision: 10, scale: 3 }),
    supplierId: uuid("supplier_id").references(() => suppliers.id),
    capacity: varchar("capacity", { length: 50 }),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => ({
    plateUx: uniqueIndex("ux_vehicles_plate").on(t.plateNumber),
    plateNumberTrgmIx: index("ix_vehicles_plate_number_trgm").using(
      "gin",
      sql`replace(${t.plateNumber}, ' ', '') gin_trgm_ops`,
    ),
  }),
);

// DRIVERS — UI label: "Sopir".
export const drivers = pgTable(
  "drivers",
  {
    id: id(),
    code: varchar("code", { length: 20 }).notNull(),
    name: varchar("name", { length: 255 }).notNull(),
    idCardNumber: varchar("id_card_number", { length: 30 }),
    driverLicenseNumber: varchar("driver_license_number", { length: 30 }),
    phone: varchar("phone", { length: 20 }),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => ({
    codeUx: uniqueIndex("ux_drivers_code").on(t.code),
    nameUx: uniqueIndex("ux_drivers_name").on(t.name),
    nameTrgmIx: index("ix_drivers_name_trgm").using("gin", t.name.op("gin_trgm_ops")),
  }),
);

// TRAVEL_ALLOWANCE_RATES — UI label: "Uang Jalan".
// Unique active row per (origin, destination, category) combination.
export const travelAllowanceRates = pgTable(
  "travel_allowance_rates",
  {
    id: id(),
    originLocationId: uuid("origin_location_id")
      .notNull()
      .references(() => locations.id),
    destinationLocationId: uuid("destination_location_id")
      .notNull()
      .references(() => locations.id),
    vehicleCategoryId: uuid("vehicle_category_id")
      .notNull()
      .references(() => categories.id),
    amount: numeric("amount", { precision: 15, scale: 2 }).notNull(),
    currency: varchar("currency", { length: 10 }).notNull().default("IDR"),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => ({
    activePairUx: uniqueIndex("ux_tar_active_pair")
      .on(t.originLocationId, t.destinationLocationId, t.vehicleCategoryId)
      .where(sql`${t.isActive} = true`),
  }),
);
