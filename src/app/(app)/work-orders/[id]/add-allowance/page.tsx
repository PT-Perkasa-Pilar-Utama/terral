import type { JSX } from "react";
import type { Metadata } from "next";
import AddAllowanceView from "@/features/work-orders/add-allowance/add-allowance.view";
import { ErrorBoundary } from "@/components/app-shell/error-boundary";

// Penambahan Uang Jalan. Super Admin only. Reachable from the Ongoing action
// menu when the primary voucher is `redeemed` (AC-05.01..07). Issues a fresh
// additional voucher with an independent QR (AC-12.04) — printable from the
// related /print/additional-vouchers route.

export const metadata: Metadata = {
  title: "Tambah Uang Jalan | Terral",
  description: "Halaman tambah uang jalan",
};

export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<JSX.Element> {
  const { id } = await params;
  return (
    <ErrorBoundary>
      <AddAllowanceView spkId={id} />
    </ErrorBoundary>
  );
}
