"use client";

import { useState, useEffect, useCallback } from "react";
import { printApi } from "./print.api";

export type PrintPresenterResult = {
  htmlContent: string | null;
  error: string | null;
};

function usePrintDocumentPresenter(
  fetchHtml: (id: string) => Promise<string>,
  id: string,
): PrintPresenterResult {
  const [htmlContent, setHtmlContent] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchDocument() {
      try {
        const html = await fetchHtml(id);
        setHtmlContent(html);

        setTimeout(() => {
          window.print();
        }, 300);
      } catch {
        setError("Terjadi kesalahan jaringan saat memuat dokumen");
      }
    }

    fetchDocument();
  }, [fetchHtml, id]);

  return { htmlContent, error };
}

export function usePrintWorkOrderPresenter(id: string): PrintPresenterResult {
  const fetchHtml = useCallback((fetchId: string) => printApi.getWorkOrderHtml(fetchId), []);
  return usePrintDocumentPresenter(fetchHtml, id);
}

export function usePrintVoucherPresenter(id: string): PrintPresenterResult {
  const fetchHtml = useCallback((fetchId: string) => printApi.getVoucherHtml(fetchId), []);
  return usePrintDocumentPresenter(fetchHtml, id);
}

export function usePrintAdditionalVoucherPresenter(id: string): PrintPresenterResult {
  const fetchHtml = useCallback(
    (fetchId: string) => printApi.getAdditionalVoucherHtml(fetchId),
    [],
  );
  return usePrintDocumentPresenter(fetchHtml, id);
}
