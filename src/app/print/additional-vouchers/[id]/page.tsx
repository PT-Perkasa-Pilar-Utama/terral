import Link from "next/link";
import { EndpointTester } from "@/components/app-shell/endpoint-tester";

// Print route for the additional Voucher UJ Tambahan (Super Admin issued).
// Owns its own QR token, independent from the primary voucher (AC-12.04).
export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<React.JSX.Element> {
  const { id } = await params;
  return (
    <main className="mx-auto max-w-md p-8">
      <h1 className="text-xl font-semibold">Cetak Voucher UJ Tambahan · {id}</h1>
      <p className="mt-2 text-sm text-slate-600">
        Placeholder. Final voucher HTML is rendered by BE-S3-03.
      </p>
      <div className="mt-8 space-y-6">
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
            Print Voucher UJ Tambahan
          </p>
          <EndpointTester
            method="GET"
            path={`/api/v1/documents/additional-vouchers/${id}`}
            notes="Layout per AC-12.02. Distinct QR from primary voucher (AC-12.04)."
          />
        </div>
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
            Reprint
          </p>
          <EndpointTester
            method="POST"
            path={`/api/v1/documents/additional-vouchers/${id}/reprint`}
            notes="Invalidates prior QR + issues a fresh one (AC-13.05 / AC-13.07 by analogy)."
          />
        </div>
      </div>
      <div className="mt-6 space-y-2">
        <p className="px-1 text-xs font-semibold uppercase tracking-wider text-slate-500">
          Related pages
        </p>
        <Link
          href="/work-orders/ongoing"
          className="block rounded-[var(--radius-input)] border border-[var(--color-divider)] bg-[var(--color-surface-elevated)] px-4 py-2 text-sm text-slate-700 hover:bg-slate-50"
        >
          ← Close (back to Ongoing)
        </Link>
      </div>
    </main>
  );
}
