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
              No
            </TableHead>
            <TableHead rowSpan={2} className="align-middle">
              Tanggal
            </TableHead>
            <TableHead rowSpan={2} className="align-middle">
              Nama Pelanggan
            </TableHead>
            <TableHead rowSpan={2} className="align-middle">
              Asal
            </TableHead>
            <TableHead rowSpan={2} className="align-middle">
              Tujuan
            </TableHead>
            <TableHead rowSpan={2} className="align-middle">
              No. SJ BDS
            </TableHead>
            <TableHead rowSpan={2} className="align-middle">
              Nopol
            </TableHead>
            <TableHead rowSpan={2} className="align-middle">
              Nama Material
            </TableHead>
            <TableHead colSpan={2} className="text-center border-b border-gray-200">
              Qty Loading
            </TableHead>
            <TableHead colSpan={2} className="text-center border-b border-gray-200">
              Qty Unloading
            </TableHead>
            <TableHead colSpan={2} className="text-center border-b border-gray-200">
              Selisih Load-Unload
            </TableHead>
            <TableHead rowSpan={2} className="align-middle">
              Harsat
            </TableHead>
            <TableHead rowSpan={2} className="align-middle">
              DPP
            </TableHead>
            <TableHead rowSpan={2} className="align-middle">
              PPN
            </TableHead>
            <TableHead rowSpan={2} className="align-middle">
              Total
            </TableHead>
          </TableRow>
          <TableRow>
            <TableHead
              className="text-center border-r border-gray-200/50"
              aria-label="Qty Loading (Ton)"
            >
              Ton
            </TableHead>
            <TableHead
              className="text-center border-r border-gray-200"
              aria-label="Qty Loading (M3)"
            >
              M3
            </TableHead>
            <TableHead
              className="text-center border-r border-gray-200/50"
              aria-label="Qty Unloading (Ton)"
            >
              Ton
            </TableHead>
            <TableHead
              className="text-center border-r border-gray-200"
              aria-label="Qty Unloading (M3)"
            >
              M3
            </TableHead>
            <TableHead
              className="text-center border-r border-gray-200/50"
              aria-label="Selisih Load-Unload (Ton)"
            >
              Ton
            </TableHead>
            <TableHead className="text-center" aria-label="Selisih Load-Unload (M3)">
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
