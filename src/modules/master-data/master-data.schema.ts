// docs/technical-specs/06-data-model.md and docs/api-specs/07-master-data.md.
import { z } from "@/lib/zod";
import { categoryTypeSchema } from "@terral/shared";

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
  default_unit: z.enum(["ton", "m3", "RIT", ""]),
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
  default_unit: z.enum(["ton", "m3", "RIT", ""]),
});
export type MaterialCreate = z.infer<typeof materialCreateSchema>;
export const materialPatchSchema = materialCreateSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: "Payload pembaruan tidak boleh kosong",
  });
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
export const locationCreateSchema = z.object({
  code: z
    .string()
    .trim()
    .min(1, "Kode ID Lokasi wajib diisi")
    .max(20, "Kode ID Lokasi maksimal 20 karakter")
    .transform((v) => v.toUpperCase()),
  name: z
    .string()
    .trim()
    .min(1, "Lokasi Asal dan Tujuan wajib diisi")
    .max(255, "Lokasi Asal dan Tujuan maksimal 255 karakter")
    .transform((v) => v.toUpperCase()),
  type: z.enum(["origin", "destination", "bidirectional"]),
});
export type LocationCreate = z.infer<typeof locationCreateSchema>;
export const locationPatchSchema = locationCreateSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: "Payload pembaruan tidak boleh kosong",
  });
export type LocationPatch = z.infer<typeof locationPatchSchema>;

export const vehicleSchema = z.object({
  id: z.string().uuid(),
  plate_number: z.string(),
  vehicle_type: z.enum(["internal", "external"]),
  vehicle_category: z.string(),
  length_cm: z.number().int().nullable().optional(),
  width_cm: z.number().int().nullable().optional(),
  height_cm: z.number().int().nullable().optional(),
  volume_m3: z.number().nullable().optional(),
  supplier_id: z.string().uuid().nullable().optional(),
  supplier_name: z.string().nullable().optional(),
  capacity: z.string().nullable(),
  is_active: z.boolean(),
  created_at: isoTimestamp,
  updated_at: isoTimestamp,
});
export type Vehicle = z.infer<typeof vehicleSchema>;

export const vehicleCreateSchema = z.object({
  plate_number: z
    .string()
    .trim()
    .min(1, "Nomor plat wajib diisi")
    .max(20, "Nomor plat maksimal 20 karakter")
    .transform((v) => {
      const cleanPlate = v.replace(/\s+/g, "").toUpperCase();
      const match = cleanPlate.match(/^([A-Z]{1,2})(\d{1,4})([A-Z]{0,3})$/);
      if (match) {
        const [, prefix, numbers, suffix] = match;
        return suffix ? `${prefix} ${numbers} ${suffix}` : `${prefix} ${numbers}`;
      }
      return cleanPlate;
    }),
  vehicle_type: z.enum(["internal", "external"], { error: "Tipe kendaraan wajib dipilih" }),
  vehicle_category: z.string().min(1, "Kategori kendaraan wajib diisi"),
  length_cm: z.number().int().positive().nullable().optional(),
  width_cm: z.number().int().positive().nullable().optional(),
  height_cm: z.number().int().positive().nullable().optional(),
  volume_m3: z.number().positive().nullable().optional(),
  supplier_id: z.string().uuid().nullable().optional(),
  capacity: z.string().nullable().optional(),
});
export type VehicleCreate = z.infer<typeof vehicleCreateSchema>;
export const vehiclePatchSchema = vehicleCreateSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: "Payload pembaruan tidak boleh kosong",
  });
export type VehiclePatch = z.infer<typeof vehiclePatchSchema>;

export const driverSchema = z.object({
  id: z.string().uuid(),
  code: z.string(),
  name: z.string(),
  id_card_number: z.string().nullable(),
  driver_license_number: z.string().nullable(),
  phone: z.string().nullable(),
  is_active: z.boolean(),
  created_at: isoTimestamp,
  updated_at: isoTimestamp,
});
export type Driver = z.infer<typeof driverSchema>;

export const driverCreateSchema = z.object({
  code: z
    .string()
    .trim()
    .min(1, "Kode ID Sopir wajib diisi")
    .max(20, "Kode ID Sopir maksimal 20 karakter")
    .transform((v) => v.replace(/\s+/g, " ").toUpperCase()),
  name: z
    .string()
    .trim()
    .min(1, "Nama sopir wajib diisi")
    .max(255, "Nama sopir maksimal 255 karakter")
    .transform((v) => v.replace(/\s+/g, " ").toUpperCase()),
  id_card_number: z.string().nullable().optional(),
  driver_license_number: z.string().nullable().optional(),
  phone: z.string().nullable().optional(),
});
export type DriverCreate = z.infer<typeof driverCreateSchema>;
export const driverPatchSchema = driverCreateSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: "Payload pembaruan tidak boleh kosong",
  });
export type DriverPatch = z.infer<typeof driverPatchSchema>;

export const userSchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  username: z.string(),
  role: z.enum(["fieldman_1", "fieldman_2", "super_admin", "cashier"]),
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
  role: z.enum(["fieldman_1", "fieldman_2", "super_admin", "cashier"], {
    error: "Role wajib dipilih",
  }),
});
export type UserCreate = z.infer<typeof userCreateSchema>;
export const userPatchSchema = userCreateSchema.partial();
export type UserPatch = z.infer<typeof userPatchSchema>;

export const travelAllowanceRateSchema = z.object({
  id: z.string().uuid(),
  origin_location: z.object({ id: z.string().uuid(), code: z.string(), name: z.string() }),
  destination_location: z.object({ id: z.string().uuid(), code: z.string(), name: z.string() }),
  vehicle_category: z.string(),
  amount: numericString,
  currency: z.string(),
  is_active: z.boolean(),
});
export type TravelAllowanceRate = z.infer<typeof travelAllowanceRateSchema>;

export const travelAllowanceRateCreateSchema = z.object({
  origin_location_id: z.string().uuid(),
  destination_location_id: z.string().uuid(),
  vehicle_category: z.string().min(1, "Kategori kendaraan wajib diisi"),
  amount: z.number().int().nonnegative(),
  currency: z.string().default("IDR"),
});
export type TravelAllowanceRateCreate = z.infer<typeof travelAllowanceRateCreateSchema>;
export const travelAllowanceRatePatchSchema = travelAllowanceRateCreateSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: "Payload pembaruan tidak boleh kosong",
  });
export type TravelAllowanceRatePatch = z.infer<typeof travelAllowanceRatePatchSchema>;

export const supplierSchema = z.object({
  id: z.string().uuid(),
  code: z.string(),
  name: z.string(),
  inisial: z.string(),
  category: z.string(),
  is_active: z.boolean(),
  created_at: isoTimestamp,
  updated_at: isoTimestamp,
});
export type Supplier = z.infer<typeof supplierSchema>;

export const supplierCreateSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Nama pemasok wajib diisi")
    .max(255, "Nama pemasok maksimal 255 karakter")
    .transform((v) => v.replace(/\s+/g, " ").toUpperCase()),
  inisial: z
    .string()
    .trim()
    .min(1, "Inisial pemasok wajib diisi")
    .max(50, "Inisial pemasok maksimal 50 karakter")
    .transform((v) => v.replace(/\s+/g, " ").toUpperCase()),
  category: z.string().min(1, "Kategori pemasok wajib diisi"),
});
export type SupplierCreate = z.infer<typeof supplierCreateSchema>;
export const supplierPatchSchema = supplierCreateSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: "Payload pembaruan tidak boleh kosong",
  });
export type SupplierPatch = z.infer<typeof supplierPatchSchema>;

export const categorySchema = z.object({
  id: z.string().uuid(),
  type: categoryTypeSchema,
  name: z.string(),
  is_active: z.boolean(),
});
export type Category = z.infer<typeof categorySchema>;

export const categoryCreateSchema = z.object({
  type: categoryTypeSchema,
  name: z
    .string()
    .trim()
    .min(1, "Nama kategori wajib diisi")
    .max(50, "Nama kategori maksimal 50 karakter")
    .transform((v) => v.replace(/\s+/g, " ").toUpperCase()),
});
export type CategoryCreate = z.infer<typeof categoryCreateSchema>;

export const categoryPatchSchema = categoryCreateSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: "Payload pembaruan tidak boleh kosong",
  });
export type CategoryPatch = z.infer<typeof categoryPatchSchema>;

export const categoriesListQuerySchema = z.object({
  type: z.string().optional(),
});
export type CategoriesListQuery = z.infer<typeof categoriesListQuerySchema>;
