import type { Metadata } from "next";
import { ErrorBoundary } from "@/components/app-shell/error-boundary";
import { VoucherRedemptionView } from "@/features/voucher-redemption/voucher-redemption.view";

export const metadata: Metadata = {
  title: "Pencairan Uang Jalan | Terral",
  description: "Halaman pencairan uang jalan",
};

export default function Page(): React.JSX.Element {
  return (
    <ErrorBoundary>
      <VoucherRedemptionView />
    </ErrorBoundary>
  );
}
