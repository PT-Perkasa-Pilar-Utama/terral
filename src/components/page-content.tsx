import type { JSX, ReactNode } from "react";

export type PageContentProps = {
  description?: ReactNode;
  children: ReactNode;
  className?: string;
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
}: PageContentProps): JSX.Element {
  return (
    <div className={`w-full ${className}`}>
      {description && (
        <div className="pt-4 px-4 sm:px-6 mb-6">
          <p className="text-sm text-gray-500">{description}</p>
        </div>
      )}
      {children}
    </div>
  );
}
