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
