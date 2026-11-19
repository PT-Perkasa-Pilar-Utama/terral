"use client";

import type { JSX } from "react";
import { useSaleHaulagePresenter } from "./sale-haulage.presenter";
import { ReportPageShell } from "../components/report-page-shell";
import { SaleHaulageFilters } from "./components/sale-haulage-filters";
import Pagination from "@/components/data-table/pagination";
import { TableRow, TableHead, TableCell } from "@/components/table";
import { isReportColumnVisible } from "@/features/reporting/reporting-columns";
import { formatDate } from "@/lib/utils";

export default function SaleHaulageView(): JSX.Element {
  const presenter = useSaleHaulagePresenter();
  const {
    data,
    totals,
    visibleColumns,
    isLoading,
    isExporting,
    page,
    limit,
    totalCount,
    setPage,
    handleExport,
    hasActiveFilters,
  } = presenter;

  const showCustomer = isReportColumnVisible(visibleColumns, "nama_pelanggan");
  const showOrigin = isReportColumnVisible(visibleColumns, "asal");
  const showDestination = isReportColumnVisible(visibleColumns, "tujuan");
  const showLoading = isReportColumnVisible(visibleColumns, "qty_loading_ton");
  const showUnloading = isReportColumnVisible(visibleColumns, "qty_unloading_ton");
  const showSelisih = isReportColumnVisible(visibleColumns, "selisih_ton");
  const totalsLabelColSpan = 5 + [showCustomer, showOrigin, showDestination].filter(Boolean).length;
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
            {showCustomer && (
              <TableHead rowSpan={2} className="align-middle">
                Nama Pelanggan
              </TableHead>
            )}
            {showOrigin && (
              <TableHead rowSpan={2} className="align-middle">
                Asal
              </TableHead>
            )}
            {showDestination && (
              <TableHead rowSpan={2} className="align-middle">
                Tujuan
              </TableHead>
            )}
            <TableHead rowSpan={2} className="align-middle">
              No. SJ BDS
            </TableHead>
            <TableHead rowSpan={2} className="align-middle">
              Nopol
            </TableHead>
            <TableHead rowSpan={2} className="align-middle">
              Nama Material
            </TableHead>
            {showLoading && (
              <TableHead colSpan={2} className="text-center border-b border-gray-200">
                Qty Loading
              </TableHead>
            )}
            {showUnloading && (
              <TableHead colSpan={2} className="text-center border-b border-gray-200">
                Qty Unloading
              </TableHead>
            )}
            {showSelisih && (
              <TableHead colSpan={2} className="text-center border-b border-gray-200">
                Selisih Load-Unload
              </TableHead>
            )}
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
            {showLoading && (
              <>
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
              </>
            )}
            {showUnloading && (
              <>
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
              </>
            )}
            {showSelisih && (
              <>
                <TableHead
                  className="text-center border-r border-gray-200/50"
                  aria-label="Selisih Load-Unload (Ton)"
                >
                  Ton
                </TableHead>
                <TableHead className="text-center" aria-label="Selisih Load-Unload (M3)">
                  M3
                </TableHead>
              </>
            )}
          </TableRow>
        </>
      }
      tableBody={data.map((row, index) => (
        <TableRow key={index}>
          <TableCell className="text-center text-gray-900">
            {(page - 1) * limit + index + 1}
          </TableCell>
          <TableCell>{formatDate(row.tanggal, false)}</TableCell>
          {showCustomer && <TableCell>{row.nama_pelanggan}</TableCell>}
          {showOrigin && <TableCell>{row.asal}</TableCell>}
          {showDestination && <TableCell>{row.tujuan}</TableCell>}
          <TableCell>{row.no_sj_bds}</TableCell>
          <TableCell>{row.nopol}</TableCell>
          <TableCell>{row.nama_material}</TableCell>
          {showLoading && (
            <>
              <TableCell className="text-right">{row.qty_loading_ton ?? "-"}</TableCell>
              <TableCell className="text-right">{row.qty_loading_m3 ?? "-"}</TableCell>
            </>
          )}
          {showUnloading && (
            <>
              <TableCell className="text-right">{row.qty_unloading_ton ?? "-"}</TableCell>
              <TableCell className="text-right">{row.qty_unloading_m3 ?? "-"}</TableCell>
            </>
          )}
          {showSelisih && (
            <>
              <TableCell className="text-right">{row.selisih_ton}</TableCell>
              <TableCell className="text-right">{row.selisih_m3}</TableCell>
            </>
          )}
          <TableCell className="text-right">{row.harsat ?? "-"}</TableCell>
          <TableCell className="text-right">{row.dpp ?? "-"}</TableCell>
          <TableCell className="text-right">{row.ppn ?? "-"}</TableCell>
          <TableCell className="text-right">{row.total ?? "-"}</TableCell>
        </TableRow>
      ))}
      totalsRow={
        <TableRow>
          <TableCell colSpan={totalsLabelColSpan} className="text-center font-bold">
            TOTAL
          </TableCell>
          {showLoading && (
            <>
              <TableCell className="font-bold text-right">
                {totals?.qty_loading_ton ?? "-"}
              </TableCell>
              <TableCell className="font-bold text-right">
                {totals?.qty_loading_m3 ?? "-"}
              </TableCell>
            </>
          )}
          {showUnloading && (
            <>
              <TableCell className="font-bold text-right">
                {totals?.qty_unloading_ton ?? "-"}
              </TableCell>
              <TableCell className="font-bold text-right">
                {totals?.qty_unloading_m3 ?? "-"}
              </TableCell>
            </>
          )}
          {showSelisih && (
            <>
              <TableCell className="font-bold text-right">{totals?.selisih_ton ?? "-"}</TableCell>
              <TableCell className="font-bold text-right">{totals?.selisih_m3 ?? "-"}</TableCell>
            </>
          )}
          <TableCell className="font-bold text-right"></TableCell>
          <TableCell className="font-bold text-right">{totals?.dpp ?? "-"}</TableCell>
          <TableCell className="font-bold text-right">{totals?.ppn ?? "-"}</TableCell>
          <TableCell className="font-bold text-right">{totals?.total ?? "-"}</TableCell>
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
