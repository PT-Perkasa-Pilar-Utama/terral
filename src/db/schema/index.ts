// Barrel for the Drizzle schema. drizzle-kit reads this file (configured via
// `drizzle.config.ts` -> `schema: "./src/db/schema/index.ts"`). Repository
// code imports either from `@/db/schema` (this file) or from the per-table
// subpaths directly.
export * from "./master";
export * from "./work-orders";
export * from "./audit";

// Drizzle-inferred row types. Modules import these directly when they need a
// concrete shape (e.g. for repository return types). Per docs/CODING_STANDARD,
// these are not the API DTO — that lives in the per-endpoint schema.
import type {
  users,
  suppliers,
  vehicleCategories,
  categories,
  customers,
  materials,
  locations,
  vehicles,
  drivers,
  travelAllowanceRates,
} from "./master";
import type {
  workOrders,
  workOrderVolumes,
  workOrderAttachments,
  vouchers,
  voucherRedemptions,
} from "./work-orders";
import type { auditLogs } from "./audit";

export type UserRow = typeof users.$inferSelect;
export type SupplierRow = typeof suppliers.$inferSelect;
export type VehicleCategoryRow = typeof vehicleCategories.$inferSelect;
export type CategoryRow = typeof categories.$inferSelect;
export type CustomerRow = typeof customers.$inferSelect;
export type MaterialRow = typeof materials.$inferSelect;
export type LocationRow = typeof locations.$inferSelect;
export type VehicleRow = typeof vehicles.$inferSelect;
export type DriverRow = typeof drivers.$inferSelect;
export type TravelAllowanceRateRow = typeof travelAllowanceRates.$inferSelect;
export type WorkOrderRow = typeof workOrders.$inferSelect;
export type WorkOrderVolumeRow = typeof workOrderVolumes.$inferSelect;
export type WorkOrderAttachmentRow = typeof workOrderAttachments.$inferSelect;
export type VoucherRow = typeof vouchers.$inferSelect;
export type VoucherRedemptionRow = typeof voucherRedemptions.$inferSelect;
export type AuditLogRow = typeof auditLogs.$inferSelect;
