import Link from "next/link";
import { EndpointTester } from "@/components/app-shell/endpoint-tester";

// Print route for the primary Voucher Uang Jalan. The reprint endpoint
// invalidates the prior QR and inserts a new active row (AC-13.05).
export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<React.JSX.Element> {
  const { id } = await params;
  return (
    <main className="mx-auto max-w-md p-8">
      <h1 className="text-xl font-semibold">Cetak Voucher UJ · {id}</h1>
      <p className="mt-2 text-sm text-slate-600">
        Placeholder. Final voucher HTML (with inline SVG QR) is rendered by BE-S1-12.
      </p>
      <div className="mt-8 space-y-6">
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
            Print Voucher UJ
          </p>
          <EndpointTester
            method="GET"
            path={`/api/v1/documents/vouchers/${id}`}
            notes="Voucher layout per AC-04.03."
          />
        </div>
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
            Reprint Voucher UJ
          </p>
          <EndpointTester
            method="POST"
            path={`/api/v1/documents/vouchers/${id}/reprint`}
            notes="Invalidates the prior QR + issues a new active row (AC-13.05). Hidden in the UI when status = redeemed (AC-13.07)."
          />
        </div>
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
            Redeem (public — what the sopir's phone hits)
          </p>
          <EndpointTester
            method="POST"
            path={`/api/v1/documents/vouchers/${id}/redeem`}
            notes="No auth. Transitions status → redeemed. Surface here only for sanity testing."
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
