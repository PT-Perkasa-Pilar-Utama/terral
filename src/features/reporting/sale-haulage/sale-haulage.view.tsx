"use client";

import type { JSX } from "react";
import { useSaleHaulagePresenter } from "./sale-haulage.presenter";
import { ReportPageShell } from "../components/report-page-shell";
import { SaleHaulageFilters } from "./components/sale-haulage-filters";
import Pagination from "@/components/data-table/pagination";
import { TableRow, TableHead, TableCell } from "@/components/table";

export default function SaleHaulageView(): JSX.Element {
  const presenter = useSaleHaulagePresenter();
  const {
    data,
    totals,
    isLoading,
    isExporting,
    page,
    limit,
    totalCount,
    setPage,
    handleExport,
    hasActiveFilters,
  } = presenter;

  return (
    <ReportPageShell
      title="REKAPITULASI PENJUALAN JASA ANGKUT"
      isLoading={isLoading}
      isExporting={isExporting}
      onExport={handleExport}
      isEmpty={data.length === 0}
      hasActiveFilters={hasActiveFilters}
      filters={<SaleHaulageFilters {...presenter} />}
      tableHead={
        <>
          <TableRow>
            <TableHead rowSpan={2} className="align-middle">
              NO
            </TableHead>
            <TableHead rowSpan={2} className="align-middle">
              TANGGAL
            </TableHead>
            <TableHead rowSpan={2} className="align-middle">
              NAMA PELANGGAN
            </TableHead>
            <TableHead rowSpan={2} className="align-middle">
              ASAL
            </TableHead>
            <TableHead rowSpan={2} className="align-middle">
              TUJUAN
            </TableHead>
            <TableHead rowSpan={2} className="align-middle">
              NO. SJ BDS
            </TableHead>
            <TableHead rowSpan={2} className="align-middle">
              NOPOL
            </TableHead>
            <TableHead rowSpan={2} className="align-middle">
              NAMA MATERIAL
            </TableHead>
            <TableHead colSpan={2} className="text-center border-b border-gray-200">
              QTY LOADING
            </TableHead>
            <TableHead colSpan={2} className="text-center border-b border-gray-200">
              QTY UNLOADING
            </TableHead>
            <TableHead colSpan={2} className="text-center border-b border-gray-200">
              SELISIH LOAD-UNLOAD
            </TableHead>
            <TableHead rowSpan={2} className="align-middle">
              HARSAT
            </TableHead>
            <TableHead rowSpan={2} className="align-middle">
              DPP
            </TableHead>
            <TableHead rowSpan={2} className="align-middle">
              PPN
            </TableHead>
            <TableHead rowSpan={2} className="align-middle">
              TOTAL
            </TableHead>
          </TableRow>
          <TableRow>
            <TableHead
              className="text-center border-r border-gray-200/50"
              aria-label="QTY LOADING (TON)"
            >
              TON
            </TableHead>
            <TableHead
              className="text-center border-r border-gray-200"
              aria-label="QTY LOADING (M3)"
            >
              M3
            </TableHead>
            <TableHead
              className="text-center border-r border-gray-200/50"
              aria-label="QTY UNLOADING (TON)"
            >
              TON
            </TableHead>
            <TableHead
              className="text-center border-r border-gray-200"
              aria-label="QTY UNLOADING (M3)"
            >
              M3
            </TableHead>
            <TableHead
              className="text-center border-r border-gray-200/50"
              aria-label="SELISIH LOAD-UNLOAD (TON)"
            >
              TON
            </TableHead>
            <TableHead className="text-center" aria-label="SELISIH LOAD-UNLOAD (M3)">
              M3
            </TableHead>
          </TableRow>
        </>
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
