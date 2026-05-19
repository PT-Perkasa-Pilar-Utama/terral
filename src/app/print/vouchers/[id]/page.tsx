"use client";

import type { JSX } from "react";
import { useEffect, useState, use } from "react";
import { getAccessToken } from "@/lib/api-client";
import { Loader2 } from "lucide-react";

export default function PrintVoucherPage({
  params,
}: {
  params: Promise<{ id: string }>;
}): JSX.Element {
  const { id } = use(params);
  const [htmlContent, setHtmlContent] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchDocument() {
      try {
        const token = getAccessToken();
        // Mengarah ke API Voucher
        const res = await fetch(`/api/v1/documents/vouchers/${id}`, {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        });

        if (!res.ok) {
          setError("Gagal memuat dokumen Voucher");
          return;
        }

        const html = await res.text();
        setHtmlContent(html);

        // Beri jeda sedikit agar SVG QR Code selesai dirender
        setTimeout(() => {
          window.print();
        }, 300);
      } catch {
        setError("Terjadi kesalahan jaringan saat memuat dokumen");
      }
    }

    fetchDocument();
  }, [id]);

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

  // Merender HTML mentah yang dikirim oleh Backend
  return <div dangerouslySetInnerHTML={{ __html: htmlContent }} />;
}
