import SuppliersView from "@/features/master-data/suppliers/suppliers.view";
import type { Metadata } from "next";
import { ErrorBoundary } from "@/components/app-shell/error-boundary";

export const metadata: Metadata = {
  title: "Daftar Supplier | Terral",
  description: "Halaman daftar supplier",
};

export default function Page(): React.JSX.Element {
  return (
    <ErrorBoundary>
      <SuppliersView />
    </ErrorBoundary>
  );
}
