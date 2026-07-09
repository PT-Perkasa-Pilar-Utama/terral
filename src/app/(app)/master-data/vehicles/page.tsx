import type { JSX } from "react";
import { VehiclesView } from "@/features/master-data/vehicles/vehicles.view";
import { ErrorBoundary } from "@/components/app-shell/error-boundary";

export default function Page(): JSX.Element {
  return (
    <ErrorBoundary>
      <VehiclesView />
    </ErrorBoundary>
  );
}
