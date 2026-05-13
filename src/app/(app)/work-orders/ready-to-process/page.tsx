import { PlaceholderPage } from "@/components/app-shell/placeholder-page";
import { SAMPLE_WORK_ORDER_ID } from "@/components/app-shell/sample-ids";

// Ready To Process list. Per textual designs:
//   - Fieldman 1: "Detail SPK" only (AC-13.08)
//   - Fieldman 2: "Proses SPK" only (AC-13.09)
//   - Super Admin: "Detail SPK" + "Reprint SPK" (AC-13.10)
export default function Page(): React.JSX.Element {
  return (
    <PlaceholderPage
      title='Surat Perintah Kerja (SPK) — "Ready To Process"'
      card="FE-S2-03 / FE-S2-12 / FE-S2-13"
      endpoints={[
        {
          method: "GET",
          path: "/api/v1/work-orders?status=ready_to_process&page=1&limit=20",
          label: "List Ready To Process",
          notes: "AC-13.02, AC-13.04.",
        },
        {
          method: "POST",
          path: "/api/v1/auth/logout",
          label: "Logout (topbar)",
        },
      ]}
      links={[
        { href: "/login", label: "Logout" },
        {
          href: `/work-orders/${SAMPLE_WORK_ORDER_ID}/detail`,
          label: "Detail SPK",
          notes: "Fieldman 1 + Super Admin row action (AC-13.08 / AC-13.10)",
        },
        {
          href: `/work-orders/${SAMPLE_WORK_ORDER_ID}/process`,
          label: "Proses SPK",
          notes: "Fieldman 2 row action (AC-13.09)",
        },
        {
          href: `/print/work-orders/${SAMPLE_WORK_ORDER_ID}`,
          label: "Reprint SPK",
          notes: "Super Admin row action (AC-13.10)",
        },
        { href: "/work-orders/ongoing", label: "Ongoing (sub-menu)" },
        { href: "/work-orders/done", label: "Done (sub-menu)" },
      ]}
    />
  );
}
