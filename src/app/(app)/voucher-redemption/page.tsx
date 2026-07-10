import type { Metadata } from "next";
import { ErrorBoundary } from "@/components/app-shell/error-boundary";
import { VoucherRedemptionView } from "@/features/voucher-redemption/voucher-redemption.view";


export const metadata: Metadata = {
  title: "Penukaran Voucher | Terral",
  description: "Halaman penukaran voucher",
};

export default function Page(): React.JSX.Element {
  return (
    <ErrorBoundary>
      <VoucherRedemptionView />
    </ErrorBoundary>
  );
}
