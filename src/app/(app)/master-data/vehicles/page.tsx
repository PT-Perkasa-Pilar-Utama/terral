import type { JSX } from "react";
import type { Metadata } from "next";
import { VehiclesView } from "@/features/master-data/vehicles/vehicles.view";
import { ErrorBoundary } from "@/components/app-shell/error-boundary";

export const metadata: Metadata = {
  title: "Daftar Kendaraan | Terral",
  description: "Halaman daftar kendaraan",
};

export default function Page(): JSX.Element {
  return (
    <ErrorBoundary>
      <VehiclesView />
    </ErrorBoundary>
  );
}
