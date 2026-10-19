import TravelAllowanceView from "@/features/reporting/travel-allowance/travel-allowance.view";
import type { Metadata } from "next";
import { ErrorBoundary } from "@/components/app-shell/error-boundary";

export const metadata: Metadata = {
  title: "Rekapitulasi Uang Jalan | BDS",
  description: "Halaman rekapitulasi uang jalan",
};

export default function Page(): React.JSX.Element {
  return (
    <ErrorBoundary>
      <TravelAllowanceView />
    </ErrorBoundary>
  );
}
