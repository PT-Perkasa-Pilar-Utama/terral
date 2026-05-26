import type { JSX, ReactNode } from "react";

export type PageContentProps = {
  description?: ReactNode;
  children: ReactNode;
  className?: string;
};

export function PageContent({
  description,
  children,
  className = "",
}: PageContentProps): JSX.Element {
  return (
    <div className={`p-4 sm:p-6 max-w-7xl mx-auto w-full ${className}`}>
      {description && (
        <div className="mb-6">
          <p className="text-sm text-gray-500">{description}</p>
        </div>
      )}
      {children}
    </div>
  );
}
