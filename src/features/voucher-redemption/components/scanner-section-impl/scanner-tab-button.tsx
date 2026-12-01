import type { JSX } from "react";

type ScannerTabButtonProps = {
  label: string;
  active: boolean;
  onClick: () => void;
};

export function ScannerTabButton({ label, active, onClick }: ScannerTabButtonProps): JSX.Element {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex-1 px-4 py-1.5 text-sm font-medium text-center transition-colors cursor-pointer ${
        active ? "bg-blue-50 text-blue-700" : "text-gray-500 hover:bg-gray-50 hover:text-gray-700"
      }`}
    >
      {label}
    </button>
  );
}
