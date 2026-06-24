import CustomersView from "@/features/master-data/customers/customers.view";
import { ErrorBoundary } from "@/components/app-shell/error-boundary";

export default function Page(): React.JSX.Element {
  return (
    <ErrorBoundary>
      <CustomersView />
    </ErrorBoundary>
  );
}
