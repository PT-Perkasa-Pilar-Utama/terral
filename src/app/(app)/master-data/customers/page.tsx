import CustomersView from "@/features/master-data/customers/customers.view";
import type { Metadata } from "next";
import { ErrorBoundary } from "@/components/app-shell/error-boundary";

export const metadata: Metadata = {
  title: "Daftar Pelanggan | Terral",
  description: "Halaman daftar pelanggan",
};

export default function Page(): React.JSX.Element {
  return (
    <ErrorBoundary>
      <CustomersView />
    </ErrorBoundary>
  );
}
