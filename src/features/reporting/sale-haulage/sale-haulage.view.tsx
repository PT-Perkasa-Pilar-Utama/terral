"use client";

import type { JSX } from "react";
import { useSaleHaulagePresenter } from "./sale-haulage.presenter";
import { ReportPageShell } from "../components/report-page-shell";
import { Input } from "@/components/input";
import Pagination from "@/components/data-table/pagination";
import { TableRow, TableHead, TableCell } from "@/components/table";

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
    handleExport,
    hasActiveFilters,
  } = useSaleHaulagePresenter();

  return (
    <ReportPageShell
      title="REKAPITULASI PENJUALAN JASA ANGKUT"
      isLoading={isLoading}
      isExporting={isExporting}
      onExport={handleExport}
      isEmpty={data.length === 0}
      hasActiveFilters={hasActiveFilters}
      filters={
        <div className="px-4 sm:px-6 pt-4 mb-4 flex flex-col sm:flex-row sm:items-center gap-2">
          <span className="font-medium text-sm text-gray-600 mr-1">Tanggal:</span>
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <div className="flex-1 sm:w-36">
              <Input
                type="date"
                aria-label="Tanggal Mulai"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="text-sm w-full"
              />
            </div>
            <span className="text-gray-400 shrink-0">-</span>
            <div className="flex-1 sm:w-36">
              <Input
                type="date"
                aria-label="Tanggal Akhir"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="text-sm w-full"
              />
            </div>
          </div>
        </div>
      }
      tableHead={
        <TableRow>
          <TableHead>NO</TableHead>
          <TableHead>TANGGAL</TableHead>
          <TableHead>NAMA PELANGGAN</TableHead>
          <TableHead>ASAL</TableHead>
          <TableHead>TUJUAN</TableHead>
          <TableHead>NO. SJ BDS</TableHead>
          <TableHead>NOPOL</TableHead>
          <TableHead>NAMA MATERIAL</TableHead>
          <TableHead>QTY LOADING (TON)</TableHead>
          <TableHead>QTY LOADING (M3)</TableHead>
          <TableHead>QTY UNLOADING (TON)</TableHead>
          <TableHead>QTY UNLOADING (M3)</TableHead>
          <TableHead>SELISIH LOAD-UNLOAD (TON)</TableHead>
          <TableHead>SELISIH LOAD-UNLOAD (M3)</TableHead>
          <TableHead>HARSAT</TableHead>
          <TableHead>DPP</TableHead>
          <TableHead>PPN</TableHead>
          <TableHead>TOTAL</TableHead>
        </TableRow>
      }
      tableBody={data.map((row, index) => (
        <TableRow key={index}>
          <TableCell className="font-medium text-gray-900">
            {(page - 1) * limit + index + 1}
          </TableCell>
          <TableCell>{row.tanggal}</TableCell>
          <TableCell>{row.nama_pelanggan}</TableCell>
          <TableCell>{row.asal}</TableCell>
          <TableCell>{row.tujuan}</TableCell>
          <TableCell>{row.no_sj_bds}</TableCell>
          <TableCell>{row.nopol}</TableCell>
          <TableCell>{row.nama_material}</TableCell>
          <TableCell>{row.qty_loading_ton ?? "-"}</TableCell>
          <TableCell>{row.qty_loading_m3 ?? "-"}</TableCell>
          <TableCell>{row.qty_unloading_ton ?? "-"}</TableCell>
          <TableCell>{row.qty_unloading_m3 ?? "-"}</TableCell>
          <TableCell>{row.selisih_load_unload_ton ?? row.selisih_ton ?? "-"}</TableCell>
          <TableCell>{row.selisih_load_unload_m3 ?? row.selisih_m3 ?? "-"}</TableCell>
          <TableCell>{row.harsat ?? "-"}</TableCell>
          <TableCell>{row.dpp ?? "-"}</TableCell>
          <TableCell>{row.ppn ?? "-"}</TableCell>
          <TableCell>{row.total ?? "-"}</TableCell>
        </TableRow>
      ))}
      totalsRow={
        <TableRow>
          <TableCell colSpan={8} className="text-left font-bold">
            TOTAL
          </TableCell>
          <TableCell className="font-bold">{totals?.qty_loading_ton ?? "-"}</TableCell>
          <TableCell className="font-bold">{totals?.qty_loading_m3 ?? "-"}</TableCell>
          <TableCell className="font-bold">{totals?.qty_unloading_ton ?? "-"}</TableCell>
          <TableCell className="font-bold">{totals?.qty_unloading_m3 ?? "-"}</TableCell>
          <TableCell className="font-bold">
            {totals?.selisih_load_unload_ton ?? totals?.selisih_ton ?? "-"}
          </TableCell>
          <TableCell className="font-bold">
            {totals?.selisih_load_unload_m3 ?? totals?.selisih_m3 ?? "-"}
          </TableCell>
          <TableCell className="font-bold">-</TableCell>
          <TableCell className="font-bold">{totals?.dpp ?? "-"}</TableCell>
          <TableCell className="font-bold">{totals?.ppn ?? "-"}</TableCell>
          <TableCell className="font-bold">{totals?.total ?? "-"}</TableCell>
        </TableRow>
      }
      pagination={
        <Pagination
          page={page}
          limit={limit}
          totalCount={totalCount}
          onPageChange={setPage}
          hideLimitChanger
        />
      }
    />
  );
}
