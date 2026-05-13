import { PlaceholderPage } from "@/components/app-shell/placeholder-page";
import { SAMPLE_WORK_ORDER_ID } from "@/components/app-shell/sample-ids";

// Done list. Per textual designs (every role):
//   - Fieldman 1: "Detail SPK" only (AC-13.11)
//   - Fieldman 2: "Detail SPK" + "Edit SPK" (AC-13.12)
//   - Super Admin: "Detail SPK" + "Edit SPK" (AC-13.13)
// Done rows surface `display_number` with the role+order-type prefix
// (`TM/TO.INT/EXT.YYMMDD-XXXX`, AC-09.09).
export default function Page(): React.JSX.Element {
  return (
    <PlaceholderPage
      title='Surat Perintah Kerja (SPK) — "Done"'
      card="FE-S2-09 / FE-S2-12 / FE-S3-09 / FE-S3-10"
      endpoints={[
        {
          method: "GET",
          path: "/api/v1/work-orders?status=done&page=1&limit=20",
          label: "List Done",
          notes: "AC-13.03, AC-13.04. Includes display_number per AC-09.09.",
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
          notes: "All roles row action (AC-13.11 / 13.12 / 13.13)",
        },
        {
          href: `/work-orders/${SAMPLE_WORK_ORDER_ID}/edit`,
          label: "Edit SPK",
          notes: "Fieldman 2 + Super Admin only (AC-13.12 / 13.13)",
        },
        { href: "/work-orders/ongoing", label: "Ongoing (sub-menu)" },
        { href: "/work-orders/ready-to-process", label: "Ready To Process (sub-menu)" },
      ]}
    />
  );
}
