import { PlaceholderPage } from "@/components/app-shell/placeholder-page";
import type { Metadata } from "next";
import { ErrorBoundary } from "@/components/app-shell/error-boundary";

// Riwayat Pencairan — Halaman Khusus Mobile untuk Kasir

export const metadata: Metadata = {
  title: "Riwayat Penukaran Voucher | Terral",
  description: "Halaman riwayat penukaran voucher",
};

export default function Page(): React.JSX.Element {
  return (
    <ErrorBoundary>
      <PlaceholderPage
        title="Riwayat Pencairan (Mobile)"
        card="US-28"
        endpoints={[
          {
            method: "GET",
            path: "/api/v1/documents/voucher-redemptions?page=1&limit=20",
            label: "Riwayat Pencairan",
            notes: "AC-28.01",
          },
        ]}
        links={[{ href: "/voucher-redemption", label: "Kembali ke Scan Voucher" }]}
      />
    </ErrorBoundary>
  );
}
