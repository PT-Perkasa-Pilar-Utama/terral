import type { JSX } from "react";
import type { UserRole } from "./types";
import { ROLE_LABELS } from "./types";

const ROLE_BADGE_CLASS: Record<UserRole, string> = {
  fieldman_1:
    "inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium border bg-green-100 text-green-700 border-green-200",
  fieldman_2:
    "inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium border bg-purple-100 text-purple-700 border-purple-200",
  super_admin:
    "inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium border bg-blue-100 text-blue-700 border-blue-200",
};

const ROLE_DOT_CLASS: Record<UserRole, string> = {
  fieldman_1: "w-1.5 h-1.5 rounded-full bg-green-500",
  fieldman_2: "w-1.5 h-1.5 rounded-full bg-purple-500",
  super_admin: "w-1.5 h-1.5 rounded-full bg-blue-500",
};

export type RoleBadgeProps = {
  role: UserRole;
};

export default function RoleBadge({ role }: RoleBadgeProps): JSX.Element {
  return (
    <span className={ROLE_BADGE_CLASS[role]}>
      <span className={ROLE_DOT_CLASS[role]} />
      {ROLE_LABELS[role]}
    </span>
  );
}
