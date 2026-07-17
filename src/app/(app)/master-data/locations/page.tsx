import LocationsView from "@/features/master-data/locations/locations.view";
import type { Metadata } from "next";
import { ErrorBoundary } from "@/components/app-shell/error-boundary";

export const metadata: Metadata = {
  title: "Daftar Lokasi | BDS",
  description: "Halaman daftar lokasi",
};

export default function Page(): React.JSX.Element {
  return (
    <ErrorBoundary>
      <LocationsView />
    </ErrorBoundary>
  );
}
