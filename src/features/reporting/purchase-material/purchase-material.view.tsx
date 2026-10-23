"use client";

import type { JSX } from "react";
import { usePurchaseMaterialPresenter } from "./purchase-material.presenter";
import { ReportPageShell } from "../components/report-page-shell";
import { CascadingFilterSelect } from "@/features/reporting/components/cascading-multi-select";
import { DateRangeFilter } from "@/features/reporting/components/date-range-filter";
import {
  ReportFilterGrid,
  ReportFilterRow,
} from "@/features/reporting/components/report-filter-grid";
import { getFilterOptions } from "@/features/reporting/reporting-filter.api";
import Pagination from "@/components/data-table/pagination";
import { TableRow, TableHead, TableCell } from "@/components/table";
import { isReportColumnVisible } from "@/features/reporting/reporting-columns";
import { formatDate } from "@/lib/utils";

export default function PurchaseMaterialView(): JSX.Element {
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
    dateFrom,
    setDateFrom,
    dateTo,
    setDateTo,
    supplierIds,
    setSupplierIds,
    materialIds,
    setMaterialIds,
    handleExport,
    hasActiveFilters,
  } = usePurchaseMaterialPresenter();

  const showSupplier = isReportColumnVisible(visibleColumns, "nama_pemasok");
  const showMaterial = isReportColumnVisible(visibleColumns, "nama_material");
  const totalsLabelColSpan = 5 + [showSupplier, showMaterial].filter(Boolean).length;

  return (
    <ReportPageShell
      title="REKAPITULASI PEMBELIAN MATERIAL"
      isLoading={isLoading}
      isExporting={isExporting}
      onExport={handleExport}
      isEmpty={data.length === 0}
      hasActiveFilters={hasActiveFilters}
      filters={
        <ReportFilterGrid>
          <ReportFilterRow>
            <DateRangeFilter
              label="Tanggal"
              dateFrom={dateFrom}
              dateTo={dateTo}
              onDateChange={(from, to) => {
                setDateFrom(from);
                setDateTo(to);
                setSupplierIds([]);
                setMaterialIds([]);
                setPage(1);
              }}
            />

            <CascadingFilterSelect
              label="Nama Pemasok"
              allLabel="Semua Pemasok"
              selectedIds={supplierIds}
              onChange={setSupplierIds}
              fetcher={(q) =>
                getFilterOptions({
                  report: "purchase-material",
                  filter: "supplier",
                  date_from: dateFrom,
                  date_to: dateTo,
                  q,
                })
              }
            />

            <CascadingFilterSelect
              label="Nama Material"
              allLabel="Semua Material"
              selectedIds={materialIds}
              isDisabled={supplierIds.length === 0}
              disabledTooltip="Pilih Pemasok terlebih dahulu"
              onChange={setMaterialIds}
              fetcher={(q) =>
                getFilterOptions({
                  report: "purchase-material",
                  filter: "material",
                  date_from: dateFrom,
                  date_to: dateTo,
                  supplier_id: supplierIds,
                  q,
                })
              }
            />
          </ReportFilterRow>
        </ReportFilterGrid>
      }
      tableHead={
        <TableRow>
          <TableHead>No</TableHead>
          <TableHead>Tanggal</TableHead>
          {showSupplier && <TableHead>Nama Pemasok</TableHead>}
          <TableHead>No. DO BDS</TableHead>
          <TableHead>No. SJ BDS</TableHead>
          <TableHead>Nopol</TableHead>
          {showMaterial && <TableHead>Nama Material</TableHead>}
          <TableHead>Qty (Ton)</TableHead>
          <TableHead>Qty (M3)</TableHead>
          <TableHead>Harsat</TableHead>
          <TableHead>DPP</TableHead>
          <TableHead>PPN</TableHead>
          <TableHead>Total</TableHead>
        </TableRow>
      }
      tableBody={data.map((row, index) => (
        <TableRow key={index}>
          <TableCell className="font-medium text-gray-900">
            {(page - 1) * limit + index + 1}
          </TableCell>
          <TableCell>{formatDate(row.tanggal, false)}</TableCell>
          {showSupplier && <TableCell>{row.nama_pemasok}</TableCell>}
          <TableCell>{row.no_do_bds}</TableCell>
          <TableCell>{row.no_sj_bds}</TableCell>
          <TableCell>{row.nopol}</TableCell>
          {showMaterial && <TableCell>{row.nama_material}</TableCell>}
          <TableCell className="text-right">{row.qty_ton}</TableCell>
          <TableCell className="text-right">{row.qty_m3}</TableCell>
          <TableCell className="text-right">{row.harsat ?? "-"}</TableCell>
          <TableCell className="text-right">{row.dpp ?? "-"}</TableCell>
          <TableCell className="text-right">{row.ppn ?? "-"}</TableCell>
          <TableCell className="text-right">{row.total ?? "-"}</TableCell>
        </TableRow>
      ))}
      totalsRow={
        <TableRow>
          <TableCell colSpan={totalsLabelColSpan} className="text-left font-bold">
            TOTAL
          </TableCell>
          <TableCell className="font-bold text-right">{totals?.qty_ton ?? "0.000"}</TableCell>
          <TableCell className="font-bold text-right">{totals?.qty_m3 ?? "0.000"}</TableCell>
          <TableCell className="font-bold text-right">-</TableCell>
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
