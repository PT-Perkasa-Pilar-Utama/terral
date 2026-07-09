import SuppliersView from "@/features/master-data/suppliers/suppliers.view";
import { ErrorBoundary } from "@/components/app-shell/error-boundary";

export default function Page(): React.JSX.Element {
  return (
    <ErrorBoundary>
      <SuppliersView />
    </ErrorBoundary>
  );
}
