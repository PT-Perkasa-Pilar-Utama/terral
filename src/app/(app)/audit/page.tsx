import { PlaceholderPage } from "@/components/app-shell/placeholder-page";
import { SAMPLE_WORK_ORDER_ID } from "@/components/app-shell/sample-ids";

// Edit History. Super Admin only. Filter bar + sortable table + Excel
// export. AC-14.01..04.
export default function Page(): React.JSX.Element {
  return (
    <PlaceholderPage
      title="Edit History"
      card="FE-S2-10 / FE-S2-11"
      endpoints={[
        {
          method: "GET",
          path: `/api/v1/audit?record_id=${SAMPLE_WORK_ORDER_ID}&page=1&limit=20`,
          label: "List Edit History",
          notes: "AC-14.01..03. Filterable by record_id + date range.",
        },
        {
          method: "POST",
          path: "/api/v1/audit/export",
          label: "Export to Excel",
          body: { record_id: SAMPLE_WORK_ORDER_ID, date_from: "2026-01-01", date_to: "2026-03-30" },
          notes: "AC-14.04. Returns presigned URL; the export itself is audited.",
        },
        {
          method: "POST",
          path: "/api/v1/auth/logout",
          label: "Logout (topbar)",
        },
      ]}
      links={[
        { href: "/login", label: "Logout" },
        { href: "/work-orders/ongoing", label: "Back to SPK Ongoing" },
      ]}
    />
  );
}
