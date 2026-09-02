import { Suspense } from "react";
import { ErrorBoundary } from "@/components/app-shell/error-boundary";
import LoginView from "@/features/auth/login.view";

export const metadata = {
  title: "Login - BDS",
};

export default function LoginPage(): React.JSX.Element {
  return (
    <ErrorBoundary>
      <Suspense>
        <LoginView />
      </Suspense>
    </ErrorBoundary>
  );
}
