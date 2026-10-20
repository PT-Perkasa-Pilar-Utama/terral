"use client";

import type { JSX } from "react";
import { ArrowLeft, ArrowRight, ArrowUpDown } from "lucide-react";
import { useSaleHaulagePresenter } from "./sale-haulage.presenter";
import { ReportPageShell } from "../components/report-page-shell";

const PAGE_WINDOW_SIZE = 5;

function getPageNumbers(page: number, totalPages: number): number[] {
  const start = Math.max(1, Math.min(page - 2, totalPages - PAGE_WINDOW_SIZE + 1));
  const end = Math.min(totalPages, start + PAGE_WINDOW_SIZE - 1);
  return Array.from({ length: end - start + 1 }, (_, i) => start + i);
}

export default function SaleHaulageView(): JSX.Element {
  const {
    data,
    totals,
    isLoading,
    isExporting,
    page,
    limit,
    totalCount,
    setPage,
    dateFrom,
    setDateFrom,
    dateTo,
    setDateTo,
    handleSort,
    handleExport,
  } = useSaleHaulagePresenter();

  const totalPages = Math.max(1, Math.ceil(totalCount / limit));
  const rangeStart = totalCount === 0 ? 0 : (page - 1) * limit + 1;
  const rangeEnd = Math.min(page * limit, totalCount);

  return (
    <ReportPageShell
      title="Rekapitulasi Penjualan Jasa Angkut"
      description="Halaman ini memungkinkan Anda untuk memantau rekapitulasi data penjualan jasa angkut ke pelanggan."
      isLoading={isLoading}
      isExporting={isExporting}
      onExport={handleExport}
      isEmpty={data.length === 0}
      filters={
        <div className="grid grid-cols-1 md:grid-cols-3 border border-slate-200 rounded-md overflow-hidden">
          <div className="flex items-stretch border-b border-slate-200 md:border-r">
            <span className="w-36 shrink-0 bg-slate-50 px-4 py-3 text-sm text-slate-700 border-r border-slate-200">
              Tanggal Awal
            </span>
            <div className="flex flex-1 items-center gap-2 px-3 py-2">
              <input
                type="date"
                aria-label="Tanggal Mulai"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="border border-slate-300 rounded px-2 py-1 text-sm"
              />
              <span className="text-slate-400">-</span>
              <input
                type="date"
                aria-label="Tanggal Akhir"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="border border-slate-300 rounded px-2 py-1 text-sm"
              />
            </div>
          </div>
        </div>
      }
      tableHead={
        <tr>
          <th className="px-4 py-3">NO</th>
          <th className="px-4 py-3 cursor-pointer" onClick={() => handleSort("tanggal")}>
            TANGGAL <ArrowUpDown className="inline w-3 h-3" aria-hidden />
          </th>
          <th className="px-4 py-3">NAMA PELANGGAN</th>
          <th className="px-4 py-3">ASAL</th>
          <th className="px-4 py-3">TUJUAN</th>
          <th className="px-4 py-3">NO. S/J BDS</th>
          <th className="px-4 py-3">NOPOL</th>
          <th className="px-4 py-3">NAMA MATERIAL</th>
          <th className="px-4 py-3">QTY LOADING (TON)</th>
          <th className="px-4 py-3">QTY LOADING (M3)</th>
          <th className="px-4 py-3">QTY UNLOADING (TON)</th>
          <th className="px-4 py-3">QTY UNLOADING (M3)</th>
          <th className="px-4 py-3">SELISIH LOAD-UNLOAD (TON)</th>
          <th className="px-4 py-3">SELISIH LOAD-UNLOAD (M3)</th>
          <th className="px-4 py-3">HARSAT</th>
          <th className="px-4 py-3">DPP</th>
          <th className="px-4 py-3">PPN</th>
          <th className="px-4 py-3">TOTAL</th>
        </tr>
      }
      tableBody={data.map((row, index) => (
        <tr key={index} className="hover:bg-slate-50">
          <td className="px-4 py-3 font-medium text-slate-900">{(page - 1) * limit + index + 1}</td>
          <td className="px-4 py-3">{row.tanggal}</td>
          <td className="px-4 py-3">{row.nama_pelanggan}</td>
          <td className="px-4 py-3">{row.asal}</td>
          <td className="px-4 py-3">{row.tujuan}</td>
          <td className="px-4 py-3">{row.no_sj_bds}</td>
          <td className="px-4 py-3">{row.nopol}</td>
          <td className="px-4 py-3">{row.nama_material}</td>
          <td className="px-4 py-3">{row.qty_loading_ton ?? "-"}</td>
          <td className="px-4 py-3">{row.qty_loading_m3 ?? "-"}</td>
          <td className="px-4 py-3">{row.qty_unloading_ton ?? "-"}</td>
          <td className="px-4 py-3">{row.qty_unloading_m3 ?? "-"}</td>
          <td className="px-4 py-3">{row.selisih_load_unload_ton ?? "-"}</td>
          <td className="px-4 py-3">{row.selisih_load_unload_m3 ?? "-"}</td>
          <td className="px-4 py-3">{row.harsat ?? "-"}</td>
          <td className="px-4 py-3">{row.dpp ?? "-"}</td>
          <td className="px-4 py-3">{row.ppn ?? "-"}</td>
          <td className="px-4 py-3">{row.total ?? "-"}</td>
        </tr>
      ))}
      totalsRow={
        <tr>
          <td colSpan={8} className="px-4 py-3 text-left font-bold">
            TOTAL
          </td>
          <td className="px-4 py-3 font-bold">{totals?.qty_loading_ton ?? "-"}</td>
          <td className="px-4 py-3 font-bold">{totals?.qty_loading_m3 ?? "-"}</td>
          <td className="px-4 py-3 font-bold">{totals?.qty_unloading_ton ?? "-"}</td>
          <td className="px-4 py-3 font-bold">{totals?.qty_unloading_m3 ?? "-"}</td>
          <td className="px-4 py-3 font-bold">{totals?.selisih_load_unload_ton ?? "-"}</td>
          <td className="px-4 py-3 font-bold">{totals?.selisih_load_unload_m3 ?? "-"}</td>
          <td className="px-4 py-3 font-bold">-</td>
          <td className="px-4 py-3 font-bold">{totals?.dpp ?? "-"}</td>
          <td className="px-4 py-3 font-bold">{totals?.ppn ?? "-"}</td>
          <td className="px-4 py-3 font-bold">{totals?.total ?? "-"}</td>
        </tr>
      }
      pagination={
        <div className="flex items-center justify-between text-sm text-slate-600">
          <span>
            {rangeStart} to {rangeEnd} from {totalCount} records
          </span>
          <div className="flex border border-slate-200 rounded-md overflow-hidden divide-x divide-slate-200">
            <button
              aria-label="Halaman sebelumnya"
              onClick={() => setPage(Math.max(1, page - 1))}
              disabled={page === 1 || isLoading}
              className="px-3 py-1.5 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            {getPageNumbers(page, totalPages).map((n) => (
              <button
                key={n}
                onClick={() => setPage(n)}
                disabled={isLoading}
                aria-current={n === page ? "page" : undefined}
                className={
                  n === page
                    ? "px-3 py-1.5 font-semibold text-primary bg-primary/5"
                    : "px-3 py-1.5 hover:bg-slate-50"
                }
              >
                {n}
              </button>
            ))}
            <button
              aria-label="Halaman berikutnya"
              onClick={() => setPage(page + 1)}
              disabled={page >= totalPages || isLoading}
              className="px-3 py-1.5 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      }
    />
  );
}
