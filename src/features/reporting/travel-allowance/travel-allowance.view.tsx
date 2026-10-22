"use client";

import type { JSX } from "react";
import { useTravelAllowancePresenter } from "./travel-allowance.presenter";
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

export default function TravelAllowanceView(): JSX.Element {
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
    driverIds,
    setDriverIds,
    vehicleCategoryIds,
    setVehicleCategoryIds,
    originIds,
    setOriginIds,
    destinationIds,
    setDestinationIds,
    handleExport,
    hasActiveFilters,
  } = useTravelAllowancePresenter();

  return (
    <ReportPageShell
      title="REKAPITULASI UANG JALAN"
      isLoading={isLoading}
      isExporting={isExporting}
      onExport={handleExport}
      isEmpty={data.length === 0}
      hasActiveFilters={hasActiveFilters}
      filters={
        <ReportFilterGrid>
          {/* Row 1: Tanggal Awal | Nama Sopir | Jenis Kendaraan */}
          <ReportFilterRow>
            <DateRangeFilter
              label="Tanggal"
              dateFrom={dateFrom}
              dateTo={dateTo}
              onDateChange={(from, to) => {
                setDateFrom(from);
                setDateTo(to);
                setDriverIds([]);
                setVehicleCategoryIds([]);
                setOriginIds([]);
                setDestinationIds([]);
                setPage(1);
              }}
            />

            <CascadingFilterSelect
              label="Nama Sopir"
              allLabel="Semua Sopir"
              selectedIds={driverIds}
              onChange={setDriverIds}
              fetcher={(q) =>
                getFilterOptions({
                  report: "travel-allowance",
                  filter: "driver",
                  date_from: dateFrom,
                  date_to: dateTo,
                  q,
                })
              }
            />

            <CascadingFilterSelect
              label="Jenis Kendaraan"
              allLabel="Semua Jenis Kendaraan"
              selectedIds={vehicleCategoryIds}
              isDisabled={driverIds.length === 0}
              disabledTooltip="Pilih Sopir terlebih dahulu"
              onChange={setVehicleCategoryIds}
              fetcher={(q) =>
                getFilterOptions({
                  report: "travel-allowance",
                  filter: "vehicle_category",
                  date_from: dateFrom,
                  date_to: dateTo,
                  driver_id: driverIds,
                  q,
                })
              }
            />
          </ReportFilterRow>

          {/* Row 2: Lokasi Asal | Lokasi Tujuan | Empty */}
          <ReportFilterRow>
            <CascadingFilterSelect
              label="Lokasi Asal"
              allLabel="Semua Asal"
              selectedIds={originIds}
              isDisabled={driverIds.length === 0}
              disabledTooltip="Pilih Sopir terlebih dahulu"
              onChange={setOriginIds}
              fetcher={(q) =>
                getFilterOptions({
                  report: "travel-allowance",
                  filter: "origin",
                  date_from: dateFrom,
                  date_to: dateTo,
                  driver_id: driverIds,
                  q,
                })
              }
            />

            <CascadingFilterSelect
              label="Lokasi Tujuan"
              allLabel="Semua Tujuan"
              selectedIds={destinationIds}
              isDisabled={originIds.length === 0}
              disabledTooltip="Pilih Lokasi Asal terlebih dahulu"
              onChange={setDestinationIds}
              fetcher={(q) =>
                getFilterOptions({
                  report: "travel-allowance",
                  filter: "destination",
                  date_from: dateFrom,
                  date_to: dateTo,
                  driver_id: driverIds,
                  origin_id: originIds,
                  vehicle_category_id: vehicleCategoryIds,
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
          <TableHead>Nama Sopir</TableHead>
          <TableHead>Nopol</TableHead>
          <TableHead>Jenis Kendaraan</TableHead>
          <TableHead>No. SJ BDS</TableHead>
          <TableHead>Nama Material</TableHead>
          <TableHead>Asal</TableHead>
          <TableHead>Tujuan</TableHead>
          <TableHead>Uang Jalan</TableHead>
        </TableRow>
      }
      tableBody={data.map((row, index) => (
        <TableRow key={index}>
          <TableCell className="font-medium text-gray-900">
            {(page - 1) * limit + index + 1}
          </TableCell>
          <TableCell>{row.tanggal}</TableCell>
          <TableCell>{row.nama_sopir}</TableCell>
          <TableCell>{row.nopol}</TableCell>
          <TableCell>{row.jenis_kendaraan}</TableCell>
          <TableCell>{row.no_sj_bds}</TableCell>
          <TableCell>{row.nama_material}</TableCell>
          <TableCell>{row.asal}</TableCell>
          <TableCell>{row.tujuan}</TableCell>
          <TableCell className="font-medium">{row.uang_jalan}</TableCell>
        </TableRow>
      ))}
      totalsRow={
        <TableRow>
          <TableCell colSpan={9} className="text-left font-bold">
            TOTAL
          </TableCell>
          <TableCell className="font-bold">{totals?.uang_jalan ?? "-"}</TableCell>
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
