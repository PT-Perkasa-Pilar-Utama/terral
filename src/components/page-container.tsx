import type { JSX, ReactNode } from "react";

export type PageContainerProps = {
  children: ReactNode;
  className?: string;
};

export function PageContainer({ children, className = "" }: PageContainerProps): JSX.Element {
  return (
    <div className={`flex-1 flex flex-col relative bg-gray-50/30 min-h-screen ${className}`}>
      {children}
    </div>
  );
}
