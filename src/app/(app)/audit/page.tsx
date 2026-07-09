import type { JSX } from "react";
import type { Metadata } from "next";
import { ErrorBoundary } from "@/components/app-shell/error-boundary";
import { AuditTrailPresenter } from "@/features/audit/trail/audit-trail.presenter";

// Edit History. Super Admin only. Filter bar + sortable table + Excel export.
// AC-14.01..04.

export const metadata: Metadata = {
  title: "Audit Trail | Terral",
  description: "Halaman audit trail",
};

export default function Page(): JSX.Element {
  return (
    <ErrorBoundary>
      <AuditTrailPresenter />
    </ErrorBoundary>
  );
}
