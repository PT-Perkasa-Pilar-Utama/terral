"use client";

import type { JSX } from "react";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { PageHeader } from "@/components/page-header";
import { HistorySection } from "./components/history-section";

export function VoucherHistoryMobileView(): JSX.Element {
  const router = useRouter();

  useEffect(() => {
    const mql = window.matchMedia("(min-width: 1024px)");
    const redirectIfDesktop = (): void => {
      if (mql.matches) router.replace("/voucher-redemption");
    };
    redirectIfDesktop();
    mql.addEventListener("change", redirectIfDesktop);
    return () => mql.removeEventListener("change", redirectIfDesktop);
  }, [router]);

  return (
    <div className="bg-slate-50 min-h-full">
      <PageHeader
        parentTitle="PENCAIRAN UANG JALAN"
        title="RIWAYAT"
        isSticky={true}
        onBack={() => router.push("/voucher-redemption")}
      />

      <div className="p-4">
        <HistorySection />
      </div>
    </div>
  );
}
