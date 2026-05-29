import DoneListView from "@/features/work-orders/done/done-list.view";
import { ErrorBoundary } from "@/components/app-shell/error-boundary";

export default function Page(): React.JSX.Element {
  return (
    <ErrorBoundary>
      <DoneListView />
    </ErrorBoundary>
  );
}
