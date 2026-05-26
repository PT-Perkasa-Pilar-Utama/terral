import type { JSX } from "react";
import { ArrowLeft } from "lucide-react";

export type PageHeaderProps = {
  parentTitle: string;
  title: string;
  onBack?: () => void;
  hideBackButton?: boolean;
};

export function PageHeader({
  parentTitle,
  title,
  onBack,
  hideBackButton,
}: PageHeaderProps): JSX.Element {
  const handleBack = () => {
    if (onBack) onBack();
    else window.history.back();
  };

  return (
    <div className="border-b border-gray-200 bg-white flex items-center px-4 sm:px-6 h-16 sticky top-0 z-20">
      <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap w-full max-w-7xl mx-auto">
        {!hideBackButton && (
          <button
            type="button"
            onClick={handleBack}
            className="text-gray-400 hover:text-gray-600 transition-colors shrink-0"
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
    </div>
  );
}
