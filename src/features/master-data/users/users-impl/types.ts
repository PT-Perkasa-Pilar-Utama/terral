export type UserRole = "fieldman_1" | "fieldman_2" | "super_admin";

export type UserRow = {
  id: string;
  name: string;
  username: string;
  role: UserRole;
  is_active: boolean;
};

export const ROLE_LABELS: Record<UserRole, string> = {
  fieldman_1: "Fieldman 1",
  fieldman_2: "Fieldman 2",
  super_admin: "Super Admin",
};
