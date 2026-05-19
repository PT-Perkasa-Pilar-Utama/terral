"use client";

import type { JSX } from "react";
import { Loader2 } from "lucide-react";

export type PrintDocumentViewProps = {
  htmlContent: string | null;
  error: string | null;
};

export function PrintDocumentView({ htmlContent, error }: PrintDocumentViewProps): JSX.Element {
  if (error) {
    return <div className="p-8 text-center text-red-600 font-medium">{error}</div>;
  }

  if (!htmlContent) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 size={32} className="animate-spin text-gray-400" />
      </div>
    );
  }

  return <div dangerouslySetInnerHTML={{ __html: htmlContent }} />;
}
