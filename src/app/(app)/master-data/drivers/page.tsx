import type { JSX } from "react";
import { DriversView } from "@/features/master-data/drivers/drivers.view";
import { ErrorBoundary } from "@/components/app-shell/error-boundary";

export default function Page(): JSX.Element {
  return (
    <ErrorBoundary>
      <DriversView />
    </ErrorBoundary>
  );
}
