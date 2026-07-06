import UsersView from "@/features/master-data/users/users.view";
import { ErrorBoundary } from "@/components/app-shell/error-boundary";

export default function Page(): React.JSX.Element {
  return (
    <ErrorBoundary>
      <UsersView />
    </ErrorBoundary>
  );
}
