/**
 * Central list of test accounts and where their saved login session
 * (storageState) lives on disk. Add a new entry here whenever a new
 * role/account needs its own auth.setup.ts login + storageState.
 */
/**
 * Role names match CLAUDE.md exactly: fieldman_1, fieldman_2, super_admin.
 * These are 3 genuinely different roles with different permissions (not
 * just different accounts of the same role) — see acceptance-criteria.md:
 *   - fieldman_1  -> creates SPKs (US-01..US-04)
 *   - fieldman_2  -> processes SPKs, Ongoing -> Ready to Process (US-06..US-09)
 *   - super_admin -> master data + Uang Jalan Tambahan/Dimuka (US-21..US-25)
 */
export const AUTH_FILES = {
  superAdmin: "playwright/.auth/super_admin.json",
  fieldman1: "playwright/.auth/fieldman_1.json",
  fieldman2: "playwright/.auth/fieldman_2.json",
} as const;

export type TestUser = {
  /** Role name, matches CLAUDE.md exactly. Used in test titles. */
  label: string;
  username: string;
  password: string;
  authFile: string;
};

export const TEST_USERS: TestUser[] = [
  {
    label: "super_admin",
    username: "Admin1",
    password: "Admin123!",
    authFile: AUTH_FILES.superAdmin,
  },
  {
    label: "fieldman_1",
    username: "Fieldman1",
    password: "Fieldman123!",
    authFile: AUTH_FILES.fieldman1,
  },
  {
    label: "fieldman_2",
    username: "Fieldman2",
    password: "Fieldman123!",
    authFile: AUTH_FILES.fieldman2,
  },
];
