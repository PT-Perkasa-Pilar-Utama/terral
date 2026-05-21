"use client";

import type { JSX } from "react";
import { use } from "react";
import { usePrintVoucherPresenter } from "@/features/print/print-document.presenter";
import { PrintDocumentView } from "@/features/print/print-document.view";

export default function PrintVoucherPage({
  params,
}: {
  params: Promise<{ id: string }>;
}): JSX.Element {
  const { id } = use(params);
  const presenter = usePrintVoucherPresenter(id);

  return <PrintDocumentView {...presenter} />;
}
