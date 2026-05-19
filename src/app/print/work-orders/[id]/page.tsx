"use client";

import type { JSX } from "react";
import { use } from "react";
import { usePrintWorkOrderPresenter } from "@/features/print/print-document.presenter";
import { PrintDocumentView } from "@/features/print/print-document.view";

export default function PrintWorkOrderPage({
  params,
}: {
  params: Promise<{ id: string }>;
}): JSX.Element {
  const { id } = use(params);
  const presenter = usePrintWorkOrderPresenter(id);

  return <PrintDocumentView {...presenter} />;
}
