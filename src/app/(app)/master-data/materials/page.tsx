import MaterialsView from "@/features/master-data/materials/materials.view";
import type { Metadata } from "next";
import { ErrorBoundary } from "@/components/app-shell/error-boundary";

export const metadata: Metadata = {
  title: "Daftar Material | Terral",
  description: "Halaman daftar material",
};

export default function Page(): React.JSX.Element {
  return (
    <ErrorBoundary>
      <MaterialsView />
    </ErrorBoundary>
  );
}
