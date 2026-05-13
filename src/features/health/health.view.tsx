"use client";

// View layer for the Super Admin health monitor. Pure JSX; reads state from
// the presenter hook. Designed so the user can answer two questions at a
// glance: (1) is everything OK right now, (2) which subsystem failed last.
//
// RBAC note: this view assumes the parent layout (`(app)/layout.tsx`) and the
// real auth flow (FE-S1-02) have already gated the route. Sprint-0 has no
// auth, so any reachable user sees the data — the production gate goes in
// alongside the login form. The Tech Lead's note in TASK_BREAKDOWN.md (TL-21)
// pins this responsibility.
import { useHealthPresenter } from "./health.presenter";
import type { ComponentProbeState } from "./health.presenter";

const COMPONENT_LABELS: Record<"db" | "redis" | "s3", string> = {
  db: "PostgreSQL",
  redis: "Redis",
  s3: "AWS S3",
};

type StatusPillProps = {
  status: "ok" | "degraded" | "down";
};

function StatusPill({ status }: StatusPillProps): React.JSX.Element {
  const classes: Record<"ok" | "degraded" | "down", string> = {
    ok: "bg-emerald-100 text-emerald-800 border-emerald-200",
    degraded: "bg-amber-100 text-amber-800 border-amber-200",
    down: "bg-rose-100 text-rose-800 border-rose-200",
  };
  const labels: Record<"ok" | "degraded" | "down", string> = {
    ok: "OK",
    degraded: "Degraded",
    down: "Down",
  };
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-semibold ${classes[status]}`}
    >
      {labels[status]}
    </span>
  );
}

function formatTimestamp(date: Date | null): string {
  if (date === null) return "—";
  return date.toLocaleTimeString("id-ID", { hour12: false });
}

type ComponentRowProps = {
  componentId: "db" | "redis" | "s3";
  probe: ComponentProbeState;
  aggregateLatencyMs: number | undefined;
  aggregateStatus: "ok" | "degraded" | "down";
  aggregateMessage: string | undefined;
  onProbe: () => void;
};

function ComponentRow({
  componentId,
  probe,
  aggregateLatencyMs,
  aggregateStatus,
  aggregateMessage,
  onProbe,
}: ComponentRowProps): React.JSX.Element {
  const displayStatus = probe.data?.status ?? aggregateStatus;
  const displayLatency = probe.data?.latency_ms ?? aggregateLatencyMs;
  const displayMessage = probe.data?.message ?? aggregateMessage;
  return (
    <tr className="border-b border-slate-100 last:border-b-0">
      <td className="px-4 py-3 text-sm font-medium text-slate-800">
        {COMPONENT_LABELS[componentId]}
      </td>
      <td className="px-4 py-3">
        <StatusPill status={displayStatus} />
      </td>
      <td className="px-4 py-3 text-sm tabular-nums text-slate-600">
        {displayLatency !== undefined ? `${displayLatency} ms` : "—"}
      </td>
      <td className="px-4 py-3 text-xs text-slate-500">{displayMessage ?? ""}</td>
      <td className="px-4 py-3 text-xs text-slate-400">{formatTimestamp(probe.lastCheckedAt)}</td>
      <td className="px-4 py-3 text-right">
        <button
          type="button"
          onClick={onProbe}
          disabled={probe.loading}
          className="rounded-md bg-slate-900 px-3 py-1 text-xs font-semibold text-white hover:bg-slate-700 disabled:opacity-50"
        >
          {probe.loading ? "Probing…" : "Probe"}
        </button>
      </td>
    </tr>
  );
}

export function HealthView(): React.JSX.Element {
  const {
    aggregate,
    aggregateError,
    services,
    servicesError,
    componentProbes,
    loading,
    lastRefreshedAt,
    refresh,
    probeComponent,
  } = useHealthPresenter();

  const overallStatus = aggregate?.status ?? "degraded";

  return (
    <section className="mx-auto max-w-4xl space-y-6">
      <header className="rounded-[var(--radius-card)] bg-[var(--color-surface-elevated)] p-6 shadow-sm">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Super Admin · Monitoring
            </p>
            <h1 className="mt-1 text-2xl font-semibold text-slate-800">
              Kesehatan Sistem (System Health)
            </h1>
            <p className="mt-2 text-sm text-slate-600">
              Polling /api/v1/health setiap 10 detik. Klik <code>Probe</code> untuk memeriksa satu
              komponen langsung. Halaman ini hanya tersedia untuk Super Admin.
            </p>
          </div>
          <div className="flex flex-col items-end gap-2">
            <StatusPill status={overallStatus} />
            <button
              type="button"
              onClick={refresh}
              disabled={loading}
              className="rounded-md bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-700 disabled:opacity-50"
            >
              {loading ? "Refreshing…" : "Refresh now"}
            </button>
            <p className="text-xs text-slate-400">
              Terakhir diperbarui: {formatTimestamp(lastRefreshedAt)}
            </p>
          </div>
        </div>
        {aggregateError !== null ? (
          <p className="mt-3 rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-800">
            Gagal memuat status agregat: {aggregateError}
          </p>
        ) : null}
      </header>

      <section className="rounded-[var(--radius-card)] bg-[var(--color-surface-elevated)] p-6 shadow-sm">
        <h2 className="text-base font-semibold text-slate-800">Infrastruktur</h2>
        <p className="mt-1 text-xs text-slate-500">
          Komponen eksternal yang harus tetap online agar Terral berfungsi.
        </p>
        <div className="mt-4 overflow-hidden rounded-md border border-slate-100">
          <table className="w-full table-fixed">
            <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="w-1/5 px-4 py-2">Komponen</th>
                <th className="w-24 px-4 py-2">Status</th>
                <th className="w-24 px-4 py-2">Latency</th>
                <th className="px-4 py-2">Catatan</th>
                <th className="w-32 px-4 py-2">Last probe</th>
                <th className="w-24 px-4 py-2 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="bg-white">
              <ComponentRow
                componentId="db"
                probe={componentProbes.db}
                aggregateLatencyMs={aggregate?.components.db.latency_ms}
                aggregateStatus={aggregate?.components.db.status ?? "degraded"}
                aggregateMessage={aggregate?.components.db.message}
                onProbe={() => probeComponent("db")}
              />
              <ComponentRow
                componentId="redis"
                probe={componentProbes.redis}
                aggregateLatencyMs={aggregate?.components.redis.latency_ms}
                aggregateStatus={aggregate?.components.redis.status ?? "degraded"}
                aggregateMessage={aggregate?.components.redis.message}
                onProbe={() => probeComponent("redis")}
              />
              <ComponentRow
                componentId="s3"
                probe={componentProbes.s3}
                aggregateLatencyMs={aggregate?.components.s3.latency_ms}
                aggregateStatus={aggregate?.components.s3.status ?? "degraded"}
                aggregateMessage={aggregate?.components.s3.message}
                onProbe={() => probeComponent("s3")}
              />
            </tbody>
          </table>
        </div>
      </section>

      <section className="rounded-[var(--radius-card)] bg-[var(--color-surface-elevated)] p-6 shadow-sm">
        <h2 className="text-base font-semibold text-slate-800">Modul Aplikasi</h2>
        <p className="mt-1 text-xs text-slate-500">
          Hasil <code>GET /api/v1/health/services</code> — satu baris per modul backend.
        </p>
        {servicesError !== null ? (
          <p className="mt-3 rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-800">
            Gagal memuat status modul: {servicesError}
          </p>
        ) : null}
        <ul className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
          {(services ?? []).map((entry) => (
            <li
              key={entry.module}
              className="flex items-center justify-between rounded-md border border-slate-100 px-3 py-2 text-sm"
            >
              <span className="font-medium text-slate-700">{entry.module}</span>
              <StatusPill status={entry.status} />
            </li>
          ))}
        </ul>
      </section>
    </section>
  );
}
