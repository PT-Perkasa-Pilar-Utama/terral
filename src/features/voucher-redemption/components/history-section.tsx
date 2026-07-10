"use client";

import { AlertCircle, Loader2, QrCode, Search } from "lucide-react";
import type { JSX } from "react";
import Link from "next/link";
import { useVoucherHistoryPresenter } from './voucher-history.presenter';
import type { VoucherRedemptionRow } from './voucher-history.presenter';

const currencyFormatter = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
});

const dateFormatter = new Intl.DateTimeFormat("id-ID", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  timeZone: "Asia/Jakarta",
});

const timeFormatter = new Intl.DateTimeFormat("id-ID", {
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
  timeZone: "Asia/Jakarta",
});

function formatDateTime(iso: string | null): string {
  if (!iso) return "-";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "-";
  return `${dateFormatter.format(date)} - ${timeFormatter.format(date)}`;
}

const VOUCHER_TYPE_LABEL: Record<VoucherRedemptionRow["type"], string> = {
  primary: "Voucher UJ",
  additional: "Voucher UJ Tambahan",
};

type HistorySectionProps = {
  // AC-28.01: the "Riwayat Pencairan" section carries a "Scan Voucher"
  // button back to the scan page. Shown lg:hidden — on desktop both
  // sections are already visible side by side, so it's mobile-only.
  isMobileMode?: boolean;
};

export function HistorySection({ isMobileMode }: HistorySectionProps): JSX.Element {
  const { items, totals, isLoading, error, search, handleSearchChange, refetch } =
    useVoucherHistoryPresenter();

  return (
    <div className="flex flex-col h-full bg-white border border-gray-200 rounded-lg shadow-sm overflow-hidden">
      {/* Header */}
      <div className="p-5 border-b border-gray-200 flex items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-blue-800">RIWAYAT PENCAIRAN</h2>
          <p className="text-sm text-slate-500 mt-1">
            Semua pencairan uang jalan yang pernah kamu lakukan ada di sini. Cek atau lihat kembali
            kode voucher yang sudah kamu klaim kapan saja.
          </p>
        </div>
        {isMobileMode && (
          <Link href="/voucher-redemption" className="shrink-0 lg:hidden">
            <button className="flex items-center justify-center gap-2 py-2 px-3 bg-white border border-gray-300 text-slate-700 rounded-md font-medium text-xs whitespace-nowrap hover:bg-slate-50 transition-colors">
              <QrCode size={14} /> Scan Voucher
            </button>
          </Link>
        )}
      </div>

      {/* Summary Cards — AC-28.01: Total Pencairan Voucher + Total Uang Jalan */}
      <div className="grid grid-cols-1 sm:grid-cols-2 border-b border-gray-200">
        <div className="p-4 bg-blue-50/60 border-b sm:border-b-0 sm:border-r border-gray-100">
          <div className="flex items-center gap-2 mb-2">
            <span className="w-1 h-3.5 rounded-full bg-blue-500" />
            <span className="text-xs font-semibold text-blue-600">Total Pencairan Voucher</span>
          </div>
          <p className="text-2xl font-bold text-slate-800">{totals.totalRedemptionsCount}</p>
        </div>
        <div className="p-4 bg-purple-50/60">
          <div className="flex items-center gap-2 mb-2">
            <span className="w-1 h-3.5 rounded-full bg-purple-500" />
            <span className="text-xs font-semibold text-purple-600">Total Uang Jalan</span>
          </div>
          <p className="text-2xl font-bold text-slate-800">
            {currencyFormatter.format(totals.totalRedeemedAmount)}
          </p>
        </div>
      </div>

      {/* Search Bar */}
      <div className="p-3 border-b border-gray-200 bg-slate-50">
        <div className="relative w-full max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
          <input
            type="text"
            value={search}
            onChange={(e) => handleSearchChange(e.target.value)}
            placeholder="Search here"
            className="w-full pl-9 pr-4 py-2 text-sm border border-gray-300 rounded-md bg-white focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
          />
        </div>
      </div>

      {/* Body: loading / error / empty / table */}
      <HistoryBody
        isLoading={isLoading}
        error={error}
        items={items}
        search={search}
        refetch={refetch}
      />
    </div>
  );
}

type HistoryBodyProps = {
  isLoading: boolean;
  error: string | null;
  items: VoucherRedemptionRow[];
  search: string;
  refetch: () => void;
};

function HistoryBody({ isLoading, error, items, search, refetch }: HistoryBodyProps): JSX.Element {
  if (isLoading) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center gap-2 py-16 text-slate-400">
        <Loader2 size={24} className="animate-spin" />
        <span className="text-sm">Memuat riwayat pencairan...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center gap-3 py-16 text-slate-500">
        <AlertCircle size={24} className="text-red-500" />
        <span className="text-sm">{error}</span>
        <button
          onClick={refetch}
          className="text-xs font-medium text-blue-600 hover:text-blue-700 border border-blue-200 rounded-md px-3 py-1.5"
        >
          Coba Lagi
        </button>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center gap-1 py-16 text-slate-400">
        <span className="text-sm font-medium">Belum ada riwayat pencairan</span>
        {search && <span className="text-xs">Coba kata kunci pencarian lain</span>}
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm text-left">
        <thead className="text-xs text-gray-500 bg-gray-50 border-b border-gray-200">
          <tr>
            <th className="px-4 py-3 font-semibold whitespace-nowrap">Jenis Voucher</th>
            <th className="px-4 py-3 font-semibold whitespace-nowrap">Nomor Voucher</th>
            <th className="px-4 py-3 font-semibold whitespace-nowrap">Tanggal Cetak</th>
            <th className="px-4 py-3 font-semibold whitespace-nowrap">Tanggal Pencairan</th>
            <th className="px-4 py-3 font-semibold whitespace-nowrap">Diterima Oleh</th>
            <th className="px-4 py-3 font-semibold whitespace-nowrap">Dicairkan Oleh</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-200">
          {items.map((row) => (
            <TableRow key={row.id} row={row} />
          ))}
        </tbody>
      </table>
    </div>
  );
}

type TableRowProps = {
  row: VoucherRedemptionRow;
};

function TableRow({ row }: TableRowProps): JSX.Element {
  return (
    <tr className="hover:bg-slate-50 transition-colors text-slate-600">
      <td className="px-4 py-3 whitespace-nowrap">{VOUCHER_TYPE_LABEL[row.type]}</td>
      <td className="px-4 py-3 whitespace-nowrap">{row.voucherNumber}</td>
      <td className="px-4 py-3 whitespace-nowrap">{formatDateTime(row.issuedAt)}</td>
      <td className="px-4 py-3 whitespace-nowrap">{formatDateTime(row.redeemedAt)}</td>
      <td className="px-4 py-3 whitespace-nowrap">{row.receivedByName}</td>
      <td className="px-4 py-3 whitespace-nowrap">{row.redeemedByName}</td>
    </tr>
  );
}
