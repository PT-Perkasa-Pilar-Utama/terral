"use client";

import type { JSX } from "react";
import { usePrintWorkOrderPresenter } from "@/features/print/print-document.presenter";
import { PrintDocumentView } from "@/features/print/print-document.view";

export function ClientPage({ id }: { id: string }): JSX.Element {
  const presenter = usePrintWorkOrderPresenter(id);
  return <PrintDocumentView {...presenter} />;
}
