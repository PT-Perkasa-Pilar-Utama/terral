import SaleMaterialView from "@/features/reporting/sale-material/sale-material.view";
import type { Metadata } from "next";
import { ErrorBoundary } from "@/components/app-shell/error-boundary";

export const metadata: Metadata = {
  title: "Rekapitulasi Penjualan Material | BDS",
  description: "Halaman rekapitulasi penjualan material",
};

export default function Page(): React.JSX.Element {
  return (
    <ErrorBoundary>
      <SaleMaterialView />
    </ErrorBoundary>
  );
}
