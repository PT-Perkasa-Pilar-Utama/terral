import type { JSX, ReactNode } from "react";

export type PageContentProps = {
  description?: ReactNode;
  children: ReactNode;
  className?: string;
  /**
   * List pages only: fill the remaining height of PageContainer so the toolbar and
   * pagination stay put while a sticky table scrolls internally.
   * @default false
   */
  fill?: boolean;
};

/**
 * PageContent wraps the main section of a page below the header.
 * Note: To support full-bleed elements (like tables that span edge-to-edge),
 * this component does not apply global horizontal padding. Consumers or child
 * components (e.g. forms, filters, pagination) must handle their own padding,
 * typically using "px-4 sm:px-6".
 */
export function PageContent({
  description,
  children,
  className = "",
  fill = false,
}: PageContentProps): JSX.Element {
  return (
    <div className={`w-full pt-4 ${fill ? "flex flex-1 min-h-0 flex-col" : ""} ${className}`}>
      {description && <p className="text-sm text-gray-500 px-4 sm:px-6 mb-6">{description}</p>}
      {children}
    </div>
  );
}
