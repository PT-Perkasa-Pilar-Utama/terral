"use client";

import { AlertCircle, QrCode, Search } from "lucide-react";
import type { JSX } from "react";
import Pagination from "@/components/data-table/pagination";
import { TotalCard } from "@/components/total-card";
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

const DATE_FIELD_OPTIONS = [
  { value: "redeemed_at", label: "Tanggal Pencairan" },
  { value: "issued_at", label: "Tanggal Cetak" },
] as const;

export function HistorySection(): JSX.Element {
  const {
    items,
    totals,
    isLoading,
    error,
    search,
    dateFrom,
    dateTo,
    dateField,
    page,
    pageSize,
    handleSearchChange,
    handleDateFromChange,
    handleDateToChange,
    handleDateFieldChange,
    handlePageChange,
    handleLimitChange,
    refetch,
  } = useVoucherHistoryPresenter();

  return (
    <div className="flex flex-col h-full bg-white border-l border-b border-gray-200 overflow-hidden">
      <div className="p-5 border-b border-gray-200">
        <h2 className="text-base font-bold text-primary">RIWAYAT PENCAIRAN</h2>
        <p className="text-sm text-slate-500 mt-1">
          Riwayat pencairan voucher uang jalan. Ubah rentang tanggal atau gunakan pencarian untuk
          menemukan riwayat pencairan voucher.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 border-b border-gray-200">
        <TotalCard
          label="Total Pencairan Voucher"
          value={totals.totalRedemptionsCount}
          color="green"
          className="bg-green-50"
        />
        <TotalCard
          label="Total Uang Jalan"
          value={formatCurrency(totals.totalRedeemedAmount)}
          color="purple"
          className="bg-purple-50 border-r-0"
        />
      </div>

      <div className="p-3 border-b border-gray-200 bg-slate-50 flex flex-col gap-2">
        <div className="flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
            <input
              type="text"
              value={search}
              onChange={(e) => handleSearchChange(e.target.value)}
              placeholder="Cari no. voucher atau penerima..."
              className="w-full pl-9 pr-4 py-2 text-sm border border-gray-300 rounded-md bg-white focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
            />
          </div>
          <select
            aria-label="Jenis tanggal"
            value={dateField}
            onChange={(e) => handleDateFieldChange(e.target.value)}
            className="w-full sm:w-auto py-2 px-2 text-sm border border-gray-300 rounded-md bg-white focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
          >
            {DATE_FIELD_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <div className="grid grid-cols-2 sm:flex sm:items-center gap-2">
            <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2">
              <label className="text-sm text-slate-500 shrink-0" htmlFor="date-from">
                Dari
              </label>
              <input
                id="date-from"
                type="date"
                value={dateFrom}
                onChange={(e) => handleDateFromChange(e.target.value)}
                className="w-full sm:w-auto py-2 px-2 text-sm border border-gray-300 rounded-md bg-white focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
            <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2">
              <label className="text-sm text-slate-500 shrink-0" htmlFor="date-to">
                Sampai
              </label>
              <input
                id="date-to"
                type="date"
                value={dateTo}
                onChange={(e) => handleDateToChange(e.target.value)}
                className="w-full sm:w-auto py-2 px-2 text-sm border border-gray-300 rounded-md bg-white focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
          </div>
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
      <div className="lg:hidden flex flex-col items-center justify-center gap-2 py-16 text-slate-400">
        <span className="text-sm">Memuat riwayat pencairan...</span>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="lg:hidden flex flex-col items-center justify-center gap-1 py-16 text-slate-400">
        <span className="text-sm font-medium">Belum ada riwayat pencairan</span>
        {search && <span className="text-xs">Coba kata kunci pencarian lain</span>}
      </div>
    );
  }

  return (
    <div className="lg:hidden divide-y divide-gray-100">
      {items.map((row) => (
        <div key={row.id} className="flex gap-3 p-4">
          <QrCode size={32} className="shrink-0 text-slate-400 mt-0.5" />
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
    <div className="hidden lg:block overflow-x-auto">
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
