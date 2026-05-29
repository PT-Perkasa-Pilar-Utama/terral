import ReadyListView from "@/features/work-orders/ready/ready-list.view";
import { ErrorBoundary } from "@/components/app-shell/error-boundary";

export default function Page(): React.JSX.Element {
  return (
    <ErrorBoundary>
      <ReadyListView />
    </ErrorBoundary>
  );
}
