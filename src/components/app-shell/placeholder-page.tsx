import Link from "next/link";
import { EndpointTester } from "./endpoint-tester";

// Reusable Sprint-0 placeholder. Each page.tsx specifies:
//   - `endpoints`: every API endpoint the page consumes (per the textual
//     design + ACs). The widget for each renders a method pill, the path,
//     a Send button, and the response area.
//   - `links`: the page-to-page navigation that the textual design says the
//     page actually exposes. NOT the full sitemap — only what an authorized
//     user could reach from this screen (e.g. login -> 3× ongoing-as-role,
//     ongoing -> create + edit + detail + print + logout).
//
// `card` is a comma-separated list of TASK_BREAKDOWN.md sprint cards that
// will replace this placeholder with the real implementation.

export type EndpointBinding = {
  method: "GET" | "POST" | "PATCH" | "DELETE";
  path: string;
  // Optional human label rendered above the tester (e.g. "Login", "Refresh").
  label?: string;
  body?: unknown;
  notes?: string;
};

export type PlaceholderLink = {
  href: string;
  label: string;
  notes?: string;
};

export function PlaceholderPage({
  title,
  card,
  endpoints,
  links,
}: {
  title: string;
  card?: string;
  endpoints: ReadonlyArray<EndpointBinding>;
  links: ReadonlyArray<PlaceholderLink>;
}): React.JSX.Element {
  return (
    <section className="mx-auto max-w-3xl">
      <div className="rounded-[var(--radius-card)] bg-[var(--color-surface-elevated)] p-8 shadow-sm">
        <h1 className="text-2xl font-semibold text-slate-800">{title}</h1>
        <p className="mt-2 text-sm text-slate-500">
          Placeholder page (Sprint 0 scaffold{card !== undefined ? ` · ${card}` : ""}).
        </p>
        {endpoints.length > 0 ? (
          <div className="mt-8 space-y-6">
            {endpoints.map((endpoint) => (
              <div key={`${endpoint.method}-${endpoint.path}`}>
                {endpoint.label !== undefined ? (
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    {endpoint.label}
                  </p>
                ) : null}
                <EndpointTester
                  method={endpoint.method}
                  path={endpoint.path}
                  {...(endpoint.body !== undefined ? { body: endpoint.body } : {})}
                  {...(endpoint.notes !== undefined ? { notes: endpoint.notes } : {})}
                />
              </div>
            ))}
          </div>
        ) : null}
      </div>
      {links.length > 0 ? (
        <div className="mt-6">
          <p className="mb-2 px-1 text-xs font-semibold uppercase tracking-wider text-slate-500">
            Related pages (per textual design)
          </p>
          <ul className="grid grid-cols-1 gap-2">
            {links.map((link) => (
              <li
                key={`${link.href}-${link.label}`}
                className="rounded-[var(--radius-input)] border border-[var(--color-divider)] bg-[var(--color-surface-elevated)] px-4 py-2 text-sm"
              >
                <Link
                  href={link.href}
                  aria-label={link.label}
                  className="font-medium text-slate-700 hover:underline"
                >
                  {link.label}
                </Link>
                <span className="ml-2 text-slate-400">{link.href}</span>
                {link.notes !== undefined ? (
                  <p className="mt-1 text-xs text-slate-500">{link.notes}</p>
                ) : null}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </section>
  );
}
