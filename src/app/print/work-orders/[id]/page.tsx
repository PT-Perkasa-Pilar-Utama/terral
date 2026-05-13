import Link from "next/link";
import { EndpointTester } from "@/components/app-shell/endpoint-tester";

// Print route for the SPK (two-copy layout, AC-04.01 / AC-04.04). Kept
// outside `(app)` so the topbar does not render. The only endpoint exercised
// here is the print-HTML generator; FE-S1-14 wires `window.print()` on load.
export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<React.JSX.Element> {
  const { id } = await params;
  return (
    <main className="mx-auto max-w-3xl p-8">
      <h1 className="text-xl font-semibold">Cetak SPK · {id}</h1>
      <p className="mt-2 text-sm text-slate-600">
        Placeholder. The final HTML is rendered by the endpoint below (BE-S1-11). FE-S1-14 wires{" "}
        <code>window.print()</code> on load.
      </p>
      <EndpointTester
        method="GET"
        path={`/api/v1/documents/work-orders/${id}`}
        notes="Returns the two-copy SPK print HTML per AC-04.01 / AC-04.04."
      />
      <div className="mt-6 space-y-2">
        <p className="px-1 text-xs font-semibold uppercase tracking-wider text-slate-500">
          Related pages
        </p>
        <Link
          href="/work-orders/ongoing"
          className="block rounded-[var(--radius-input)] border border-[var(--color-divider)] bg-[var(--color-surface-elevated)] px-4 py-2 text-sm text-slate-700 hover:bg-slate-50"
        >
          <span className="font-medium">← Close (back to Ongoing)</span>
        </Link>
        <Link
          href={`/work-orders/${id}/detail`}
          className="block rounded-[var(--radius-input)] border border-[var(--color-divider)] bg-[var(--color-surface-elevated)] px-4 py-2 text-sm text-slate-700 hover:bg-slate-50"
        >
          <span className="font-medium">Detail SPK</span>
          <span className="ml-2 text-xs text-slate-500">· Same SPK, read-only accordion</span>
        </Link>
      </div>
    </main>
  );
}
