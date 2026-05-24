import { CreateWorkOrderView } from "@/features/work-orders/create/create-work-order.view";
import { ErrorBoundary } from "@/components/app-shell/error-boundary";

export default function Page(): React.JSX.Element {
  return (
    <ErrorBoundary>
      <CreateWorkOrderView />
    </ErrorBoundary>
  );
}
