"use client";

import type { JSX } from "react";
import { usePurchaseHaulagePresenter } from "./purchase-haulage.presenter";
import { ReportPageShell } from "../components/report-page-shell";
import { CascadingFilterSelect } from "@/features/reporting/components/cascading-multi-select";
import { DateRangeFilter } from "@/features/reporting/components/date-range-filter";
import {
  ReportFilterGrid,
  ReportFilterRow,
  ReportFilterEmptyCell,
} from "@/features/reporting/components/report-filter-grid";
import { getFilterOptions } from "@/features/reporting/reporting-filter.api";
import Pagination from "@/components/data-table/pagination";
import { TableRow, TableHead, TableCell } from "@/components/table";

export default function PurchaseHaulageView(): JSX.Element {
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
    supplierIds,
    setSupplierIds,
    originIds,
    setOriginIds,
    destinationIds,
    setDestinationIds,
    vehicleCategoryIds,
    setVehicleCategoryIds,
    handleExport,
    hasActiveFilters,
  } = usePurchaseHaulagePresenter();

  return (
    <ReportPageShell
      title="REKAPITULASI PEMBELIAN JASA ANGKUT KENDARAAN EKSTERNAL"
      isLoading={isLoading}
      isExporting={isExporting}
      onExport={handleExport}
      isEmpty={data.length === 0}
      hasActiveFilters={hasActiveFilters}
      filters={
        <ReportFilterGrid>
          {/* Row 1: Tanggal Awal | Nama Pemasok | Lokasi Asal */}
          <ReportFilterRow>
            <DateRangeFilter
              label="Tanggal"
              dateFrom={dateFrom}
              dateTo={dateTo}
              onDateChange={(from, to) => {
                setDateFrom(from);
                setDateTo(to);
                setSupplierIds([]);
                setOriginIds([]);
                setDestinationIds([]);
                setVehicleCategoryIds([]);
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
                  report: "purchase-haulage",
                  filter: "supplier",
                  date_from: dateFrom,
                  date_to: dateTo,
                  q,
                })
              }
            />

            <CascadingFilterSelect
              label="Lokasi Asal"
              allLabel="Semua Asal"
              selectedIds={originIds}
              isDisabled={supplierIds.length === 0}
              disabledTooltip="Pilih Pemasok terlebih dahulu"
              onChange={setOriginIds}
              fetcher={(q) =>
                getFilterOptions({
                  report: "purchase-haulage",
                  filter: "origin",
                  date_from: dateFrom,
                  date_to: dateTo,
                  supplier_id: supplierIds,
                  q,
                })
              }
            />
          </ReportFilterRow>

          {/* Row 2: Lokasi Tujuan | Jenis Kendaraan | Empty */}
          <ReportFilterRow>
            <CascadingFilterSelect
              label="Lokasi Tujuan"
              allLabel="Semua Tujuan"
              selectedIds={destinationIds}
              isDisabled={originIds.length === 0}
              disabledTooltip="Pilih Lokasi Asal terlebih dahulu"
              onChange={setDestinationIds}
              fetcher={(q) =>
                getFilterOptions({
                  report: "purchase-haulage",
                  filter: "destination",
                  date_from: dateFrom,
                  date_to: dateTo,
                  supplier_id: supplierIds,
                  origin_id: originIds,
                  vehicle_category_id: vehicleCategoryIds,
                  q,
                })
              }
            />

            <CascadingFilterSelect
              label="Jenis Kendaraan"
              allLabel="Semua Jenis Kendaraan"
              selectedIds={vehicleCategoryIds}
              isDisabled={destinationIds.length === 0}
              disabledTooltip="Pilih Lokasi Tujuan terlebih dahulu"
              onChange={setVehicleCategoryIds}
              fetcher={(q) =>
                getFilterOptions({
                  report: "purchase-haulage",
                  filter: "vehicle_category",
                  date_from: dateFrom,
                  date_to: dateTo,
                  supplier_id: supplierIds,
                  origin_id: originIds,
                  destination_id: destinationIds,
                  q,
                })
              }
            />

            <ReportFilterEmptyCell />
          </ReportFilterRow>
        </ReportFilterGrid>
      }
      tableHead={
        <TableRow>
          <TableHead>No</TableHead>
          <TableHead>Tanggal</TableHead>
          <TableHead>Nama Pemasok</TableHead>
          <TableHead>Asal</TableHead>
          <TableHead>Tujuan</TableHead>
          <TableHead>No. SJ BDS</TableHead>
          <TableHead>Nopol</TableHead>
          <TableHead>Nama Material</TableHead>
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
          <TableCell>{row.tanggal}</TableCell>
          <TableCell>{row.nama_pemasok}</TableCell>
          <TableCell>{row.asal}</TableCell>
          <TableCell>{row.tujuan}</TableCell>
          <TableCell>{row.no_sj_bds}</TableCell>
          <TableCell>{row.nopol}</TableCell>
          <TableCell>{row.nama_material}</TableCell>
          <TableCell>{row.qty_ton}</TableCell>
          <TableCell>{row.qty_m3}</TableCell>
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
          <TableCell className="font-bold">{totals?.qty_ton ?? "0.000"}</TableCell>
          <TableCell className="font-bold">{totals?.qty_m3 ?? "0.000"}</TableCell>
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
