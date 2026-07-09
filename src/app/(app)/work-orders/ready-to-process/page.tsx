import ReadyListView from "@/features/work-orders/ready/ready-list.view";
import type { Metadata } from "next";
import { ErrorBoundary } from "@/components/app-shell/error-boundary";

export const metadata: Metadata = {
  title: "SPK Ready to Process | Terral",
  description: "Halaman spk siap proses",
};

export default function Page(): React.JSX.Element {
  return (
    <ErrorBoundary>
      <ReadyListView />
    </ErrorBoundary>
  );
}
