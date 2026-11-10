import PurchaseMaterialView from "@/features/reporting/purchase-material/purchase-material.view";
import type { Metadata } from "next";
import { ErrorBoundary } from "@/components/app-shell/error-boundary";

export const metadata: Metadata = {
  title: "Rekapitulasi Pembelian Material | BDS",
  description: "Halaman rekapitulasi pembelian material",
};

export default function Page(): React.JSX.Element {
  return (
    <ErrorBoundary>
      <PurchaseMaterialView />
    </ErrorBoundary>
  );
}
