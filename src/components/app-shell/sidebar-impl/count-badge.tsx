import type { JSX } from "react";

type CountBadgeProps = {
  count: number | undefined;
};

/**
 * Pill showing a quantity next to a sidebar entry. Renders nothing while the
 * count is unknown (loading, failed, or disabled) so the plain label is shown.
 */
export function CountBadge({ count }: CountBadgeProps): JSX.Element | null {
  if (count === undefined) return null;

  return (
    <span className="ml-auto inline-flex min-w-[2rem] items-center justify-center rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-bold tabular-nums text-blue-600">
      {count}
    </span>
  );
}
