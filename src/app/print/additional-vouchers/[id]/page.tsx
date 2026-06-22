"use client";

import type { JSX } from "react";
import { use } from "react";
import { usePrintAdditionalVoucherPresenter } from "@/features/print/print-document.presenter";
import { PrintDocumentView } from "@/features/print/print-document.view";

export default function PrintAdditionalVoucherPage({
  params,
}: {
  params: Promise<{ id: string }>;
}): JSX.Element {
  const { id } = use(params);
  const presenter = usePrintAdditionalVoucherPresenter(id);

  return <PrintDocumentView {...presenter} />;
}
