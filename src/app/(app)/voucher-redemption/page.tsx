import { PlaceholderPage } from "@/components/app-shell/placeholder-page";
import type { Metadata } from "next";
import { ErrorBoundary } from "@/components/app-shell/error-boundary";

// Pencairan Uang Jalan — Halaman Utama Kasir (Scan + Desktop History)

export const metadata: Metadata = {
  title: "Penukaran Voucher | Terral",
  description: "Halaman penukaran voucher",
};

export default function Page(): React.JSX.Element {
  return (
    <ErrorBoundary>
      <PlaceholderPage
        title="Pencairan Uang Jalan"
        card="US-27, US-28, US-29"
        endpoints={[
          {
            method: "GET",
            path: "/api/v1/documents/vouchers/scan?t=<token>",
            label: "Scan Lookup (Informasi Voucher)",
            notes: "AC-29.02",
          },
          {
            method: "POST",
            path: "/api/v1/documents/vouchers/:id/redeem?t=<token>",
            label: "Redeem (Bayar)",
            notes: "AC-29.04",
          },
          {
            method: "GET",
            path: "/api/v1/documents/voucher-redemptions?page=1&limit=20",
            label: "Riwayat Pencairan (Desktop section)",
            notes: "US-28",
          },
          { method: "POST", path: "/api/v1/auth/logout", label: "Logout (topbar)" },
        ]}
        links={[
          { href: "/login", label: "Logout" },
          { href: "/voucher-redemption/history", label: "Lihat Riwayat (Khusus Mobile)" },
        ]}
      />
    </ErrorBoundary>
  );
}
