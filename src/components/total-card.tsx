import type { JSX } from "react";

export type TotalCardColor = "blue" | "green" | "purple";

const TOTAL_CARD_COLORS: Record<TotalCardColor, { bg: string; text: string }> = {
  blue: { bg: "bg-blue-500", text: "text-blue-500" },
  green: { bg: "bg-green-500", text: "text-green-500" },
  purple: { bg: "bg-purple-600", text: "text-purple-600" },
};

export type TotalCardProps = {
  label: string;
  value: string | number;
  color: TotalCardColor;
  className?: string;
};

export function TotalCard({ label, value, color, className }: TotalCardProps): JSX.Element {
  const styles = TOTAL_CARD_COLORS[color];

  return (
    <div className={`px-4 sm:px-6 py-4 border-r border-gray-200 ${className || ""}`.trim()}>
      <div className="flex flex-col">
        <div className="flex items-center gap-2 mb-2">
          <div className={`w-1 h-3 rounded-sm ${styles.bg}`} />
          <span className={`text-sm font-semibold ${styles.text}`}>{label}</span>
        </div>
        <span className="text-2xl font-bold text-gray-800">{value}</span>
      </div>
    </div>
  );
}
