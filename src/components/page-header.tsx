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
      className={`border-b border-gray-200 bg-white flex flex-row flex-wrap items-start sm:items-center justify-between min-h-[48px] sm:min-h-[64px] py-3 sm:py-0 gap-3 sm:gap-0 px-4 sm:px-6 ${
        isSticky ? "sticky -top-px z-20" : "relative"
      }`}
    >
      <div className="flex flex-col sm:flex-row sm:items-center gap-0.5 sm:gap-2">
        <div className="flex items-center gap-1.5 sm:gap-2">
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

          <span className="text-primary font-bold text-sm sm:text-base break-words">
            {parentTitle}
          </span>
          <span className="text-gray-400 text-sm sm:text-base shrink-0 hidden sm:inline">/</span>
        </div>
        <span className="text-gray-600 text-xs sm:text-base font-medium sm:font-normal pl-0 sm:pl-0">
          {!hideBackButton ? <span className="sm:hidden pl-6" /> : null}
          {title}
        </span>
      </div>

      {rightSlot && (
        <div className="flex flex-wrap items-center gap-2 sm:shrink-0">{rightSlot}</div>
      )}
    </div>
  );
}
