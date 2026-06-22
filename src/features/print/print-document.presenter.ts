"use client";

import { useState, useEffect } from "react";
import { printApi } from "./print.api";

type PrintPresenterResult = {
  htmlContent: string | null;
  error: string | null;
};

export function usePrintWorkOrderPresenter(id: string): PrintPresenterResult {
  const [htmlContent, setHtmlContent] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchDocument() {
      try {
        const html = await printApi.getWorkOrderHtml(id);
        setHtmlContent(html);

        setTimeout(() => {
          window.print();
        }, 300);
      } catch {
        setError("Terjadi kesalahan jaringan saat memuat dokumen");
      }
    }

    fetchDocument();
  }, [id]);

  return { htmlContent, error };
}

export function usePrintVoucherPresenter(id: string): PrintPresenterResult {
  const [htmlContent, setHtmlContent] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchDocument() {
      try {
        const html = await printApi.getVoucherHtml(id);
        setHtmlContent(html);

        setTimeout(() => {
          window.print();
        }, 300);
      } catch {
        setError("Terjadi kesalahan jaringan saat memuat dokumen");
      }
    }

    fetchDocument();
  }, [id]);

  return { htmlContent, error };
}

export function usePrintAdditionalVoucherPresenter(id: string): PrintPresenterResult {
  const [htmlContent, setHtmlContent] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchDocument() {
      try {
        const html = await printApi.getAdditionalVoucherHtml(id);
        setHtmlContent(html);

        setTimeout(() => {
          window.print();
        }, 300);
      } catch {
        setError("Terjadi kesalahan jaringan saat memuat dokumen");
      }
    }

    fetchDocument();
  }, [id]);

  return { htmlContent, error };
}
