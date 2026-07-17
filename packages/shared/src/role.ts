import { z } from "zod";

export const roleSchema = z.enum(["fieldman_1", "fieldman_2", "super_admin", "cashier"]);
export type Role = z.infer<typeof roleSchema>;

export const ROLE_LABELS: Record<Role, string> = {
  fieldman_1: "Fieldman 1",
  fieldman_2: "Fieldman 2",
  super_admin: "Super Admin",
  cashier: "Kasir",
};
