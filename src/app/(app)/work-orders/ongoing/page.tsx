import { PlaceholderPage } from "@/components/app-shell/placeholder-page";
import {
  SAMPLE_WORK_ORDER_ID,
  SAMPLE_VOUCHER_ID,
  SAMPLE_ADDITIONAL_VOUCHER_ID,
} from "@/components/app-shell/sample-ids";
import OngoingListView from "@/features/work-orders/ongoing/ongoing-list.view";
import { ErrorBoundary } from "@/components/app-shell/error-boundary";

// SPK Ongoing list. Per textual designs (fieldman-1 + fieldman-2 +
// superadmin) this screen surfaces:
//   - the list itself (GET /work-orders?status=ongoing)
//   - a topbar Logout (POST /auth/logout, AC-16.01)
//   - a per-row "···" action menu whose entries vary by role
//     (AC-13.05 / 13.06 / 13.07).
// Sprint-0 doesn't filter by role, so every action target ships as a related
// link. The reader can mentally trace which role sees which.
export default function Page(): React.JSX.Element {
  return (
    <>
      <ErrorBoundary>
        <OngoingListView />
      </ErrorBoundary>
      <PlaceholderPage
        title='Surat Perintah Kerja (SPK) — "Ongoing"'
        card="FE-S1-05 / FE-S1-06 / FE-S2-01 / FE-S3-01"
        endpoints={[
          {
            method: "GET",
            path: "/api/v1/work-orders?status=ongoing&page=1&limit=20",
            label: "List Ongoing",
            notes: "AC-13.01, AC-13.04. Filterable by q / customer_id / date range.",
          },
          {
            method: "POST",
            path: "/api/v1/auth/logout",
            label: "Logout (topbar)",
            notes: "AC-16.01. Blacklists the refresh-token jti in Redis.",
          },
        ]}
        links={[
          { href: "/login", label: "Logout", notes: "AC-16.01" },
          {
            href: "/work-orders/create",
            label: "Buat SPK (+)",
            notes: "Fieldman 1 (AC-01.01)",
          },
          {
            href: `/work-orders/${SAMPLE_WORK_ORDER_ID}/detail`,
            label: "Detail SPK",
            notes: "Fieldman 2 + Super Admin row action (AC-11.01)",
          },
          {
            href: `/work-orders/${SAMPLE_WORK_ORDER_ID}/edit`,
            label: "Edit SPK",
            notes: "Fieldman 1 + Super Admin row action (AC-10.01)",
          },
          {
            href: `/work-orders/${SAMPLE_WORK_ORDER_ID}/additional-allowance`,
            label: "Penambah UJ",
            notes: "Super Admin row action when voucher is redeemed (AC-05.01)",
          },
          {
            href: `/print/work-orders/${SAMPLE_WORK_ORDER_ID}`,
            label: "Reprint SPK",
            notes: "Action menu (AC-13.05 / AC-13.07)",
          },
          {
            href: `/print/vouchers/${SAMPLE_VOUCHER_ID}`,
            label: "Reprint Voucher UJ",
            notes: "When SPK has Uang Jalan Dimuka (AC-13.05)",
          },
          {
            href: `/print/additional-vouchers/${SAMPLE_ADDITIONAL_VOUCHER_ID}`,
            label: "Print Voucher UJ Tambahan",
            notes: "Super Admin after Penambah UJ (AC-13.07)",
          },
          {
            href: "/work-orders/ready-to-process",
            label: "Ready To Process (sub-menu)",
          },
          { href: "/work-orders/done", label: "Done (sub-menu)" },
          {
            href: "/health",
            label: "System Health (Super Admin)",
            notes: "Polls /api/v1/health every 10 s.",
          },
        ]}
      />
    </>
  );
}
