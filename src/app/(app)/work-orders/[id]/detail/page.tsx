import type { JSX } from "react";
import type { Metadata } from "next";
import { DetailSpkView } from "@/features/work-orders/detail/detail-spk.view";
import { ErrorBoundary } from "@/components/app-shell/error-boundary";

export const metadata: Metadata = {
  title: "Detail SPK | Terral",
  description: "Halaman detail spk",
};

export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<JSX.Element> {
  const { id } = await params;
  return (
    <ErrorBoundary>
      <DetailSpkView workOrderId={id} />
    </ErrorBoundary>
  );
}
