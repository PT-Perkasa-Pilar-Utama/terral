import type { Metadata } from "next";
// The site root redirects to /work-orders/ongoing for every authenticated role
// (see next.config.ts and TL-13 auth/route guards). This file exists so the
// root path resolves before redirect middleware kicks in during a cold start.

export const metadata: Metadata = {
  title: "Dashboard | Terral",
  description: "Halaman dashboard",
};

export default function RootPage(): React.JSX.Element {
  return (
    <main className="flex min-h-screen items-center justify-center p-8 text-center">
      <div>
        <h1 className="text-2xl font-semibold">Terral</h1>
        <p className="mt-2 text-sm text-slate-600">
          Mengalihkan ke halaman <em>Surat Perintah Kerja (SPK)</em>…
        </p>
      </div>
    </main>
  );
}
