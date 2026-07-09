import CategoriesView from "@/features/master-data/categories/categories.view";
import type { Metadata } from "next";
import { ErrorBoundary } from "@/components/app-shell/error-boundary";

export const metadata: Metadata = {
  title: "Daftar Kategori | Terral",
  description: "Halaman daftar kategori",
};

export default function Page(): React.JSX.Element {
  return (
    <ErrorBoundary>
      <CategoriesView />
    </ErrorBoundary>
  );
}
