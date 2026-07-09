import { CreateWorkOrderView } from "@/features/work-orders/create/create-work-order.view";
import type { Metadata } from "next";
import { ErrorBoundary } from "@/components/app-shell/error-boundary";

export const metadata: Metadata = {
  title: "Buat SPK | Terral",
  description: "Halaman buat spk",
};

export default function Page(): React.JSX.Element {
  return (
    <ErrorBoundary>
      <CreateWorkOrderView />
    </ErrorBoundary>
  );
}
