import type { JSX } from "react";
import type { Metadata } from "next";
import { DriversView } from "@/features/master-data/drivers/drivers.view";
import { ErrorBoundary } from "@/components/app-shell/error-boundary";

export const metadata: Metadata = {
  title: "Daftar Supir | Terral",
  description: "Halaman daftar supir",
};

export default function Page(): JSX.Element {
  return (
    <ErrorBoundary>
      <DriversView />
    </ErrorBoundary>
  );
}
