import UsersView from "@/features/master-data/users/users.view";
import type { Metadata } from "next";
import { ErrorBoundary } from "@/components/app-shell/error-boundary";

export const metadata: Metadata = {
  title: "Daftar Pengguna | Terral",
  description: "Halaman daftar pengguna",
};

export default function Page(): React.JSX.Element {
  return (
    <ErrorBoundary>
      <UsersView />
    </ErrorBoundary>
  );
}
