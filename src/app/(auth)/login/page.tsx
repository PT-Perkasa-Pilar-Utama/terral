import Link from "next/link";
import { EndpointTester } from "@/components/app-shell/endpoint-tester";
import { MOCK_REQUEST as LOGIN_MOCK } from "@/modules/auth/login/login.schema";

// Sprint-0 Login page. Real form lands in FE-S1-02.
// Textual design source: docs/business/textual-design-fieldman-1.md §Login.
//
// Endpoints exercised from this page (per AC-15.01 / AC-15.02 / AC-15.03):
//   POST /api/v1/auth/login    — submit credentials
//   POST /api/v1/auth/refresh  — silent refresh on tab return / token expiry
//
// Forward navigation: on success the user lands at /work-orders/ongoing.
// Three roles each see a different action menu on that page (AC-13.05 /
// AC-13.06 / AC-13.07), so we surface three labelled jump-offs here so the
// Tech Lead can sanity-check each role-specific layout against the design.
export default function LoginPlaceholderPage(): React.JSX.Element {
  return (
    <div className="rounded-[var(--radius-card)] bg-[var(--color-surface-elevated)] p-8 shadow-sm">
      <h1 className="text-xl font-semibold">Welcome back,</h1>
      <p className="mt-1 text-sm text-slate-600">Please enter your detail to login.</p>
      <p className="mt-6 text-sm text-slate-500">
        <em>Placeholder.</em> Form lands in FE-S1-02.
      </p>

      <div className="mt-8 space-y-6">
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
            Login
          </p>
          <EndpointTester
            method="POST"
            path="/api/v1/auth/login"
            body={LOGIN_MOCK}
            notes="AC-15.01 / 15.02 / 15.03. Sets the terral_refresh HttpOnly cookie on success."
          />
        </div>
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
            Refresh
          </p>
          <EndpointTester
            method="POST"
            path="/api/v1/auth/refresh"
            notes="Reads terral_refresh cookie, mints a new access token. Auto-fired by the UI when the in-memory access token nears expiry."
          />
        </div>
      </div>

      <div className="mt-8">
        <p className="mb-2 px-1 text-xs font-semibold uppercase tracking-wider text-slate-500">
          On success, land at /work-orders/ongoing (per role)
        </p>
        <ul className="grid grid-cols-1 gap-2">
          {[
            {
              label: "Continue as Fieldman 1",
              notes: "Sees Buat SPK (+) + Edit + Reprint actions (AC-13.05)",
            },
            {
              label: "Continue as Fieldman 2",
              notes: "Sees Selesai + Detail SPK actions (AC-13.06)",
            },
            {
              label: "Continue as Super Admin",
              notes: "Sees Edit + Penambah UJ + Reprint + Audit (AC-13.07)",
            },
          ].map((entry) => (
            <li
              key={entry.label}
              className="rounded-[var(--radius-input)] border border-[var(--color-divider)] bg-[var(--color-surface-elevated)] px-4 py-2 text-sm"
            >
              <Link
                href="/work-orders/ongoing"
                aria-label={entry.label}
                className="font-medium text-slate-700 hover:underline"
              >
                {entry.label}
              </Link>
              <p className="mt-1 text-xs text-slate-500">{entry.notes}</p>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
