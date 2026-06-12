import { ErrorBoundary } from "@/components/app-shell/error-boundary";
import { ProcessSpkView } from "@/features/work-orders/process/process-spk.view";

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
