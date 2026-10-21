"use client";

import type { JSX, ReactNode } from "react";

export type ReportFilterGridProps = {
  children: ReactNode;
  className?: string;
};

export function ReportFilterGrid({ children, className = "" }: ReportFilterGridProps): JSX.Element {
  return (
    <div className={`w-full my-2.5 sm:my-3 ${className}`}>
      <div className="w-full border-y border-gray-200 divide-y divide-gray-200 bg-white">
        {children}
      </div>
    </div>
  );
}

export type ReportFilterRowProps = {
  children: ReactNode;
  className?: string;
};

export function ReportFilterRow({ children, className = "" }: ReportFilterRowProps): JSX.Element {
  return (
    <div
      className={`grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-gray-200 ${className}`}
    >
      {children}
    </div>
  );
}

export function ReportFilterEmptyCell({ className = "" }: { className?: string }): JSX.Element {
  return <div className={`hidden lg:block bg-white ${className}`} />;
}
