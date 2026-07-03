// Module-root entity schemas for master-data. One per entity. Aligned with
// docs/technical-specs/06-data-model.md and docs/api-specs/07-master-data.md.
import { z } from "@/lib/zod";

const isoTimestamp = z.string();
const numericString = z.string();

export const customerSchema = z.object({
  id: z.string().uuid(),
  code: z.string(),
  name: z.string(),
  inisial: z.string(),
  category: z.string(),
  is_active: z.boolean(),
  created_at: isoTimestamp,
  updated_at: isoTimestamp,
});
export type Customer = z.infer<typeof customerSchema>;
export const customerCreateSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Nama Pelanggan wajib diisi")
    .max(255, "Nama Pelanggan maksimal 255 karakter")
    .transform((v) => v.replace(/\s+/g, " ")),
  inisial: z
    .string()
    .trim()
    .min(1, "Inisial Pelanggan wajib diisi")
    .max(50, "Inisial Pelanggan maksimal 50 karakter")
    .transform((v) => v.replace(/\s+/g, " ")),
  category: z.string().min(1, "Kategori Pelanggan wajib diisi"),
});
export type CustomerCreate = z.infer<typeof customerCreateSchema>;
export const customerPatchSchema = customerCreateSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: "Payload pembaruan tidak boleh kosong",
  });
export type CustomerPatch = z.infer<typeof customerPatchSchema>;

export const materialSchema = z.object({
  id: z.string().uuid(),
  code: z.string(),
  name: z.string(),
  category: z.string(),
  default_unit: z.enum(["ton", "m3", "RIT"]),
  is_active: z.boolean(),
  created_at: isoTimestamp,
  updated_at: isoTimestamp,
});
export type Material = z.infer<typeof materialSchema>;
export const materialCreateSchema = z.object({
  code: z
    .string()
    .trim()
    .min(1, "Kode Barang dan Jasa wajib diisi")
    .max(20, "Kode Barang dan Jasa maksimal 20 karakter")
    .transform((v) => v.replace(/\s+/g, " ")),
  name: z
    .string()
    .trim()
    .min(1, "Nama Barang dan Jasa wajib diisi")
    .max(255, "Nama Barang dan Jasa maksimal 255 karakter")
    .transform((v) => v.replace(/\s+/g, " ")),
  category: z.string().min(1, "Kategori wajib diisi"),
  default_unit: z.enum(["ton", "m3", "RIT"]),
});
export type MaterialCreate = z.infer<typeof materialCreateSchema>;
export const materialPatchSchema = materialCreateSchema.partial();
export type MaterialPatch = z.infer<typeof materialPatchSchema>;

export const locationSchema = z.object({
  id: z.string().uuid(),
  code: z.string(),
  name: z.string(),
  type: z.enum(["origin", "destination", "bidirectional"]),
  is_active: z.boolean(),
  created_at: isoTimestamp,
  updated_at: isoTimestamp,
});
export type Location = z.infer<typeof locationSchema>;
export const locationCreateSchema = locationSchema.pick({ code: true, name: true, type: true });
export type LocationCreate = z.infer<typeof locationCreateSchema>;
export const locationPatchSchema = locationCreateSchema.partial();
export type LocationPatch = z.infer<typeof locationPatchSchema>;

export const vehicleSchema = z.object({
  id: z.string().uuid(),
  plate_number: z.string(),
  vehicle_type: z.enum(["internal", "external"]),
  capacity: z.string().nullable(),
  is_active: z.boolean(),
  created_at: isoTimestamp,
  updated_at: isoTimestamp,
});
export type Vehicle = z.infer<typeof vehicleSchema>;
export const vehicleCreateSchema = vehicleSchema
  .pick({ plate_number: true, vehicle_type: true, capacity: true })
  .partial({ capacity: true });
export type VehicleCreate = z.infer<typeof vehicleCreateSchema>;
export const vehiclePatchSchema = vehicleCreateSchema.partial();
export type VehiclePatch = z.infer<typeof vehiclePatchSchema>;

export const driverSchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  id_card_number: z.string().nullable(),
  driver_license_number: z.string().nullable(),
  phone: z.string().nullable(),
  is_active: z.boolean(),
  created_at: isoTimestamp,
  updated_at: isoTimestamp,
});
export type Driver = z.infer<typeof driverSchema>;
export const driverCreateSchema = driverSchema
  .pick({ name: true, id_card_number: true, driver_license_number: true, phone: true })
  .partial({ id_card_number: true, driver_license_number: true, phone: true });
export type DriverCreate = z.infer<typeof driverCreateSchema>;
export const driverPatchSchema = driverCreateSchema.partial();
export type DriverPatch = z.infer<typeof driverPatchSchema>;

export const userSchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  username: z.string(),
  role: z.enum(["fieldman_1", "fieldman_2", "super_admin"]),
  is_active: z.boolean(),
});
export type User = z.infer<typeof userSchema>;
export const userCreateSchema = z.object({
  name: z.string().min(1, "Nama wajib diisi"),
  username: z
    .string()
    .min(1, "Username wajib diisi")
    .max(78, "Username terlalu panjang")
    .regex(/^\S+$/, "Username tidak boleh mengandung spasi"),
  password: z.string().min(8, "Password minimal 8 karakter"),
  role: z.enum(["fieldman_1", "fieldman_2", "super_admin"], { error: "Role wajib dipilih" }),
});
export type UserCreate = z.infer<typeof userCreateSchema>;
export const userPatchSchema = userCreateSchema.partial();
export type UserPatch = z.infer<typeof userPatchSchema>;

export const travelAllowanceRateSchema = z.object({
  id: z.string().uuid(),
  origin_location: z.object({ id: z.string().uuid(), code: z.string(), name: z.string() }),
  destination_location: z.object({ id: z.string().uuid(), code: z.string(), name: z.string() }),
  amount: numericString,
  currency: z.string(),
  is_active: z.boolean(),
});
export type TravelAllowanceRate = z.infer<typeof travelAllowanceRateSchema>;
export const travelAllowanceRateCreateSchema = z.object({
  origin_location_id: z.string().uuid(),
  destination_location_id: z.string().uuid(),
  amount: z.number().int().nonnegative(),
  currency: z.string().default("IDR"),
});
export type TravelAllowanceRateCreate = z.infer<typeof travelAllowanceRateCreateSchema>;
export const travelAllowanceRatePatchSchema = travelAllowanceRateCreateSchema.partial();
export type TravelAllowanceRatePatch = z.infer<typeof travelAllowanceRatePatchSchema>;

export const categorySchema = z.object({
  id: z.string().uuid(),
  type: z.string(),
  name: z.string(),
  is_active: z.boolean(),
});
export type Category = z.infer<typeof categorySchema>;
export const categoriesListQuerySchema = z.object({
  type: z.string().optional(),
});
export type CategoriesListQuery = z.infer<typeof categoriesListQuerySchema>;
