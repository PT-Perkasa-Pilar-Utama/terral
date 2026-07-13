import type { Metadata } from "next";
import { ErrorBoundary } from "@/components/app-shell/error-boundary";
import { VoucherHistoryMobileView } from "@/features/voucher-redemption/voucher-history-mobile.view";

export const metadata: Metadata = {
  title: "Riwayat Pencairan | Terral",
  description: "Halaman riwayat pencairan uang jalan",
};

export default function Page(): React.JSX.Element {
  return (
    <ErrorBoundary>
      <VoucherHistoryMobileView />
    </ErrorBoundary>
  );
}
