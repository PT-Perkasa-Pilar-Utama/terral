import type { JSX } from "react";
import { Trash2 } from "lucide-react";
import Button from "@/components/button";

export type FloatingActionBarProps = {
  count: number;
  onAction: () => void;
  actionLabel?: string;
  disabled?: boolean;
};

/**
 * Selection bar shown while rows are selected. On list pages it sits directly
 * below the table, flush with it (same border/shadow language as `Table`),
 * so it reads as an extension of the table rather than a separate floating card.
 */
export function FloatingActionBar({
  count,
  onAction,
  actionLabel = "Hapus",
  disabled = false,
}: FloatingActionBarProps): JSX.Element | null {
  if (count === 0) return null;

  return (
    <div
      role="region"
      aria-label="Aksi item terpilih"
      className="animate-fade-in flex shrink-0 items-center justify-between gap-4 border-b border-gray-200 bg-gray-50 px-4 py-2.5 shadow-sm sm:px-6"
    >
      <span className="text-sm font-medium text-gray-700">{count} item terpilih</span>
      <Button
        variant="outline"
        onClick={onAction}
        disabled={disabled}
        className="border-red-200 bg-red-50 text-sm text-red-600 hover:border-red-300 hover:bg-red-100 hover:text-red-700"
      >
        <Trash2 size={16} /> {actionLabel}
      </Button>
    </div>
  );
}
