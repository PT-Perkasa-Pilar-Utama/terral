import SaleHaulageView from "@/features/reporting/sale-haulage/sale-haulage.view";
import type { Metadata } from "next";
import { ErrorBoundary } from "@/components/app-shell/error-boundary";

export const metadata: Metadata = {
  title: "Rekapitulasi Penjualan Jasa Angkut | BDS",
  description: "Halaman rekapitulasi penjualan jasa angkut",
};

export default function Page(): React.JSX.Element {
  return (
    <ErrorBoundary>
      <SaleHaulageView />
    </ErrorBoundary>
  );
}
