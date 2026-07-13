"use client";

import { AlertCircle, QrCode, Search } from "lucide-react";
import type { JSX } from "react";
import Pagination from "@/components/data-table/pagination";
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
  TableLoading,
  TableEmpty,
} from "@/components/table";
import { formatDisplayDateIndo, formatTime, formatCurrency } from "@/lib/utils";
import { useVoucherHistoryPresenter } from "./voucher-history.presenter";
import type { VoucherRedemptionRow } from "./voucher-history.presenter";

function formatDateTime(iso: string | null): string {
  if (!iso) return "-";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "-";
  return `${formatDisplayDateIndo(iso)} - ${formatTime(iso)}`;
}

const VOUCHER_TYPE_LABEL: Record<VoucherRedemptionRow["type"], string> = {
  primary: "Voucher UJ",
  additional: "Voucher UJ Tambahan",
};

export function HistorySection(): JSX.Element {
  const {
    items,
    totals,
    isLoading,
    error,
    search,
    page,
    pageSize,
    handleSearchChange,
    handlePageChange,
    handleLimitChange,
    refetch,
  } = useVoucherHistoryPresenter();

  return (
    <div className="flex flex-col h-full bg-white border border-gray-200 rounded-lg shadow-sm overflow-hidden">
      <div className="p-5 border-b border-gray-200">
        <h2 className="text-base font-bold text-blue-800">RIWAYAT PENCAIRAN</h2>
        <p className="text-sm text-slate-500 mt-1">
          Semua pencairan uang jalan yang pernah kamu lakukan ada di sini. Cek atau lihat kembali
          kode voucher yang sudah kamu klaim kapan saja.
        </p>
      </div>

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
            {formatCurrency(totals.totalRedeemedAmount)}
          </p>
        </div>
      </div>

      <div className="p-3 border-b border-gray-200 bg-slate-50">
        <div className="relative w-full max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
          <input
            type="text"
            value={search}
            onChange={(e) => handleSearchChange(e.target.value)}
            placeholder="Cari no. voucher atau penerima"
            className="w-full pl-9 pr-4 py-2 text-sm border border-gray-300 rounded-md bg-white focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
          />
        </div>
      </div>

      {error ? (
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
      ) : (
        <>
          <MobileHistoryList isLoading={isLoading} items={items} search={search} />
          <DesktopHistoryTable isLoading={isLoading} items={items} search={search} />
        </>
      )}

      {!isLoading && !error && items.length > 0 && (
        <Pagination
          page={page}
          limit={pageSize}
          totalCount={totals.totalRedemptionsCount}
          onPageChange={handlePageChange}
          onLimitChange={handleLimitChange}
        />
      )}
    </div>
  );
}

type HistoryListProps = {
  isLoading: boolean;
  items: VoucherRedemptionRow[];
  search: string;
};

function MobileHistoryList({ isLoading, items, search }: HistoryListProps): JSX.Element {
  if (isLoading) {
    return (
      <div className="sm:hidden flex flex-col items-center justify-center gap-2 py-16 text-slate-400">
        <span className="text-sm">Memuat riwayat pencairan...</span>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="sm:hidden flex flex-col items-center justify-center gap-1 py-16 text-slate-400">
        <span className="text-sm font-medium">Belum ada riwayat pencairan</span>
        {search && <span className="text-xs">Coba kata kunci pencarian lain</span>}
      </div>
    );
  }

  return (
    <div className="sm:hidden divide-y divide-gray-100">
      {items.map((row) => (
        <div key={row.id} className="flex gap-3 p-4">
          <QrCode size={20} className="shrink-0 text-slate-400 mt-0.5" />
          <div className="flex-1 min-w-0">
            <p className="text-xs text-slate-500">{VOUCHER_TYPE_LABEL[row.type]}</p>
            <p className="text-sm font-semibold text-slate-800">{row.voucherNumber}</p>
            <div className="mt-2 grid grid-cols-2 gap-2 text-xs">
              <div>
                <p className="text-slate-400">Tanggal Pencairan</p>
                <p className="text-slate-600">{formatDateTime(row.redeemedAt)}</p>
              </div>
              <div>
                <p className="text-slate-400">Diterima Oleh</p>
                <p className="text-slate-600">{row.receivedByName}</p>
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

function DesktopHistoryTable({ isLoading, items, search }: HistoryListProps): JSX.Element {
  return (
    <div className="hidden sm:block overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Jenis Voucher</TableHead>
            <TableHead>No. Voucher</TableHead>
            <TableHead>Tanggal Cetak</TableHead>
            <TableHead>Tanggal Pencairan</TableHead>
            <TableHead>Diterima Oleh</TableHead>
            <TableHead>Dicairkan Oleh</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>{renderTableBody({ isLoading, items, search })}</TableBody>
      </Table>
    </div>
  );
}

function renderTableBody({ isLoading, items, search }: HistoryListProps): JSX.Element {
  if (isLoading) {
    return <TableLoading colSpan={6} />;
  }

  if (items.length === 0) {
    return (
      <TableEmpty
        colSpan={6}
        message="Belum ada riwayat pencairan"
        {...(search ? { subMessage: "Coba kata kunci pencarian lain" } : {})}
      />
    );
  }

  return (
    <>
      {items.map((row) => (
        <RedemptionRow key={row.id} row={row} />
      ))}
    </>
  );
}

type RedemptionRowProps = {
  row: VoucherRedemptionRow;
};

function RedemptionRow({ row }: RedemptionRowProps): JSX.Element {
  return (
    <TableRow>
      <TableCell>{VOUCHER_TYPE_LABEL[row.type]}</TableCell>
      <TableCell>{row.voucherNumber}</TableCell>
      <TableCell>{formatDateTime(row.issuedAt)}</TableCell>
      <TableCell>{formatDateTime(row.redeemedAt)}</TableCell>
      <TableCell>{row.receivedByName}</TableCell>
      <TableCell>{row.redeemedByName}</TableCell>
    </TableRow>
  );
}
