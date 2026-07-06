import LocationsView from "@/features/master-data/locations/locations.view";
import { ErrorBoundary } from "@/components/app-shell/error-boundary";

export default function Page(): React.JSX.Element {
  return (
    <ErrorBoundary>
      <LocationsView />
    </ErrorBoundary>
  );
}
