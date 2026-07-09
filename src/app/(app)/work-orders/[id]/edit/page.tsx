import { EditSpkView } from "@/features/work-orders/edit/edit-spk.view";
import type { Metadata } from "next";
import { ErrorBoundary } from "@/components/app-shell/error-boundary";

// Note: We wrap this page in an ErrorBoundary at the route level because data fetching
// errors or missing SPK data should not crash the entire application layout, but rather
// show a contained fallback UI to the user.

export const metadata: Metadata = {
  title: "Edit SPK | Terral",
  description: "Halaman edit spk",
};

export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<React.JSX.Element> {
  const { id } = await params;
  return (
    <ErrorBoundary>
      <EditSpkView workOrderId={id} />
    </ErrorBoundary>
  );
}
