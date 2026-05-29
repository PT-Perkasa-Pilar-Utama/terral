import OngoingListView from "@/features/work-orders/ongoing/ongoing-list.view";
import { ErrorBoundary } from "@/components/app-shell/error-boundary";

export default function Page(): React.JSX.Element {
  return (
    <ErrorBoundary>
      <OngoingListView />
    </ErrorBoundary>
  );
}
