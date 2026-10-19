import type { ReactNode } from "react";
import SuperAdminGuard from "@/features/reporting/components/super-admin-guard";

export default function ReportingLayout({ children }: { children: ReactNode }): React.JSX.Element {
  return <SuperAdminGuard>{children}</SuperAdminGuard>;
}
