import DoneListView from "@/features/work-orders/done/done-list.view";
import type { Metadata } from "next";
import { ErrorBoundary } from "@/components/app-shell/error-boundary";

export const metadata: Metadata = {
  title: "SPK Done | Terral",
  description: "Halaman spk selesai",
};

export default function Page(): React.JSX.Element {
  return (
    <ErrorBoundary>
      <DoneListView />
    </ErrorBoundary>
  );
}
