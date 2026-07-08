import type { JSX } from "react";
import TravelAllowanceRatesView from "@/features/master-data/travel-allowance-rates/travel-allowance-rates.view";
import type { Metadata } from "next";
import { ErrorBoundary } from "@/components/app-shell/error-boundary";

export const metadata: Metadata = {
  title: "Daftar Uang Jalan | Terral",
  description: "Halaman daftar uang jalan",
};

export default function TravelAllowanceRatesPage(): JSX.Element {
  return (
    <ErrorBoundary>
      <TravelAllowanceRatesView />
    </ErrorBoundary>
  );
}
