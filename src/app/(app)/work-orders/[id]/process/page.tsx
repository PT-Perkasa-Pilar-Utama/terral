import { ErrorBoundary } from "@/components/app-shell/error-boundary";
import type { Metadata } from "next";
import { ProcessSpkView } from "@/features/work-orders/process/process-spk.view";

export const metadata: Metadata = {
  title: "Proses SPK | Terral",
  description: "Halaman proses spk",
};

export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<React.JSX.Element> {
  const { id } = await params;
  return (
    <ErrorBoundary>
      <ProcessSpkView workOrderId={id} />
    </ErrorBoundary>
  );
}
