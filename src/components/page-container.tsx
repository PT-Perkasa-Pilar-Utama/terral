import type { JSX, ReactNode } from "react";

export type PageContainerProps = {
  children: ReactNode;
  className?: string;
  /**
   * List pages only: take the full height of <main> (with a floor so very short
   * screens fall back to scrolling <main> instead of crushing the table).
   * @default false
   */
  fill?: boolean;
};

export function PageContainer({
  children,
  className = "",
  fill = false,
}: PageContainerProps): JSX.Element {
  return (
    <div
      className={`flex-1 flex flex-col relative bg-gray-50/30 ${
        fill ? "h-full min-h-[28rem]" : ""
      } ${className}`}
    >
      {children}
    </div>
  );
}
