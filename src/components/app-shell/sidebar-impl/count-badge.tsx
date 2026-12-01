import type { JSX } from "react";

type CountBadgeProps = {
  count: number | undefined;
  active: boolean;
};

/**
 * Pill showing a quantity next to a sidebar entry. Renders nothing while the
 * count is unknown (loading, failed, or disabled) so the plain label is shown.
 */
export function CountBadge({ count, active }: CountBadgeProps): JSX.Element | null {
  if (count === undefined) return null;

  return (
    <span
      className={`inline-flex min-w-[2rem] items-center justify-center rounded-full px-2.5 py-0.5 text-xs font-bold tabular-nums ${
        active ? "bg-blue-100 text-blue-600" : "bg-slate-200 text-slate-500"
      }`}
    >
      {count}
    </span>
  );
}
