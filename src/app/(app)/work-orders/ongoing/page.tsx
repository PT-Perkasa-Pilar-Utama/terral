import OngoingListView from "@/features/work-orders/ongoing/ongoing-list.view";
import type { Metadata } from "next";
import { ErrorBoundary } from "@/components/app-shell/error-boundary";

export const metadata: Metadata = {
  title: "SPK Ongoing | Terral",
  description: "Halaman spk sedang berjalan",
};

export default function Page(): React.JSX.Element {
  return (
    <ErrorBoundary>
      <OngoingListView />
    </ErrorBoundary>
  );
}
