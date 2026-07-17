"use client";

import type { JSX } from "react";
import { usePrintAdditionalVoucherPresenter } from "@/features/print/print-document.presenter";
import { PrintDocumentView } from "@/features/print/print-document.view";

export function ClientPage({ id }: { id: string }): JSX.Element {
  const presenter = usePrintAdditionalVoucherPresenter(id);
  return <PrintDocumentView {...presenter} />;
}
