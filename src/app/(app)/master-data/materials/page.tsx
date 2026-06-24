import MaterialsView from "@/features/materials/materials.view";
import { ErrorBoundary } from "@/components/app-shell/error-boundary";

export default function Page(): React.JSX.Element {
  return (
    <ErrorBoundary>
      <MaterialsView />
    </ErrorBoundary>
  );
}
