import type { JSX, ReactNode } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";

export type PageHeaderProps = {
  parentTitle: string;
  title: string;
  onBack?: () => void;
  hideBackButton?: boolean;
  rightSlot?: ReactNode;
  isSticky?: boolean;
};

export function PageHeader({
  parentTitle,
  title,
  onBack,
  hideBackButton,
  rightSlot,
  isSticky = true,
}: PageHeaderProps): JSX.Element {
  const router = useRouter();

  const handleBack = () => {
    if (onBack) onBack();
    else router.back();
  };

  return (
    <div
      className={`border-b border-gray-200 bg-white flex items-center justify-between h-12 sm:h-16 px-4 sm:px-6 ${
        isSticky ? "sticky -top-px z-20" : "relative"
      }`}
    >
      <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
        {!hideBackButton && (
          <button
            type="button"
            onClick={handleBack}
            className="text-gray-400 hover:text-gray-600 transition-colors shrink-0"
            aria-label="Kembali"
            title="Kembali"
          >
            <ArrowLeft size={16} />
          </button>
        )}

        <span className="text-red-600 font-bold text-sm sm:text-base wrap-break-word">
          {parentTitle}
        </span>
        <span className="text-gray-400 text-sm sm:text-base shrink-0">/</span>
        <span className="text-gray-600 text-sm sm:text-base whitespace-nowrap">{title}</span>
      </div>

      {rightSlot && <div className="flex items-center gap-2 shrink-0">{rightSlot}</div>}
    </div>
  );
}
