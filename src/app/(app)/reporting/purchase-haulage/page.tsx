import PurchaseHaulageView from "@/features/reporting/purchase-haulage/purchase-haulage.view";
import type { Metadata } from "next";
import { ErrorBoundary } from "@/components/app-shell/error-boundary";

export const metadata: Metadata = {
  title: "Rekapitulasi Pembelian Jasa Angkut | BDS",
  description: "Halaman rekapitulasi pembelian jasa angkut",
};

export default function Page(): React.JSX.Element {
  return (
    <ErrorBoundary>
      <PurchaseHaulageView />
    </ErrorBoundary>
  );
}
