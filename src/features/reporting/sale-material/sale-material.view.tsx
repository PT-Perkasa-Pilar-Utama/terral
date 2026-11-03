"use client";

import type { JSX } from "react";
import { useSaleMaterialPresenter } from "./sale-material.presenter";
import { ReportPageShell } from "../components/report-page-shell";
import { CascadingFilterSelect } from "@/features/reporting/components/cascading-multi-select";
import { DateRangeFilter } from "@/features/reporting/components/date-range-filter";
import { getFilterOptions } from "@/features/reporting/reporting-filter.api";
import {
  ReportFilterGrid,
  ReportFilterRow,
  ReportFilterEmptyCell,
} from "@/features/reporting/components/report-filter-grid";
import Pagination from "@/components/data-table/pagination";
import { TableRow, TableHead, TableCell } from "@/components/table";
import { isReportColumnVisible } from "@/features/reporting/reporting-columns";
import { formatDate } from "@/lib/utils";

export default function SaleMaterialView(): JSX.Element {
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
    customerIds,
    setCustomerIds,
    vehicleCategoryIds,
    setVehicleCategoryIds,
    materialIds,
    setMaterialIds,
    handleExport,
    hasActiveFilters,
  } = useSaleMaterialPresenter();

  const showCustomer = isReportColumnVisible(visibleColumns, "nama_pelanggan");
  const showMaterial = isReportColumnVisible(visibleColumns, "nama_material");
  const totalsLabelColSpan = 4 + (showCustomer ? 1 : 0) + (showMaterial ? 1 : 0);
  return (
    <ReportPageShell
      title="REKAPITULASI PENJUALAN MATERIAL"
      isLoading={isLoading}
      isExporting={isExporting}
      onExport={handleExport}
      isEmpty={data.length === 0}
      hasActiveFilters={hasActiveFilters}
      filters={
        <ReportFilterGrid>
          {/* Row 1: Tanggal | Pelanggan | Nama Material */}
          <ReportFilterRow>
            <DateRangeFilter
              label="Tanggal"
              dateFrom={dateFrom}
              dateTo={dateTo}
              onDateChange={(from, to) => {
                setDateFrom(from);
                setDateTo(to);
                setCustomerIds([]);
                setVehicleCategoryIds([]);
                setMaterialIds([]);
                setPage(1);
              }}
            />

            <CascadingFilterSelect
              label="Nama Pelanggan"
              allLabel="Semua Pelanggan"
              selectedIds={customerIds}
              onChange={setCustomerIds}
              fetcher={(q) =>
                getFilterOptions({
                  report: "sale-material",
                  filter: "customer",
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
              isDisabled={customerIds.length === 0}
              disabledTooltip="Pilih Pelanggan terlebih dahulu"
              onChange={setMaterialIds}
              fetcher={(q) =>
                getFilterOptions({
                  report: "sale-material",
                  filter: "material",
                  date_from: dateFrom,
                  date_to: dateTo,
                  customer_id: customerIds,
                  vehicle_category_id: vehicleCategoryIds,
                  q,
                })
              }
            />
          </ReportFilterRow>

          {/* Row 2: Jenis Kendaraan | Empty | Empty */}
          <ReportFilterRow>
            <CascadingFilterSelect
              label="Jenis Kendaraan"
              allLabel="Semua Jenis Kendaraan"
              selectedIds={vehicleCategoryIds}
              isDisabled={customerIds.length === 0}
              disabledTooltip="Pilih Pelanggan terlebih dahulu"
              onChange={setVehicleCategoryIds}
              fetcher={(q) =>
                getFilterOptions({
                  report: "sale-material",
                  filter: "vehicle_category",
                  date_from: dateFrom,
                  date_to: dateTo,
                  customer_id: customerIds,
                  material_id: materialIds,
                  q,
                })
              }
            />
            <ReportFilterEmptyCell />
            <ReportFilterEmptyCell />
          </ReportFilterRow>
        </ReportFilterGrid>
      }
      tableHead={
        <TableRow>
          <TableHead>No</TableHead>
          <TableHead>Tanggal</TableHead>
          {showCustomer && <TableHead>Nama Pelanggan</TableHead>}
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
          <TableCell className="text-center text-gray-900">
            {(page - 1) * limit + index + 1}
          </TableCell>
          <TableCell>{formatDate(row.tanggal, false)}</TableCell>
          {showCustomer && <TableCell>{row.nama_pelanggan}</TableCell>}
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
