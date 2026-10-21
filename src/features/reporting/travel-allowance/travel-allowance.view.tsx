"use client";

import type { JSX } from "react";
import { useTravelAllowancePresenter } from "./travel-allowance.presenter";
import { ReportPageShell } from "../components/report-page-shell";
import { CascadingFilterSelect } from "../components/cascading-multi-select";
import { getFilterOptions } from "../reporting-filter.api";
import { Input } from "@/components/input";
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
        <div className="px-4 sm:px-6 pt-4 mb-4 flex flex-wrap items-end gap-3">
          <div className="flex flex-col gap-1.5">
            <span className="font-medium text-xs text-gray-600">Tanggal:</span>
            <div className="flex items-center gap-2">
              <div className="w-36">
                <Input
                  type="date"
                  aria-label="Tanggal Mulai"
                  value={dateFrom}
                  onChange={(e) => setDateFrom(e.target.value)}
                  className="text-sm w-full"
                />
              </div>
              <span className="text-gray-400 shrink-0">-</span>
              <div className="w-36">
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

          <CascadingFilterSelect
            label="Nama Sopir"
            allLabel="Semua Sopir"
            selectedIds={driverIds}
            onChange={(ids) => {
              setDriverIds(ids);
              setVehicleCategoryIds([]);
              setOriginIds([]);
              setDestinationIds([]);
            }}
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
            onChange={(ids) => {
              setVehicleCategoryIds(ids);
              setOriginIds([]);
              setDestinationIds([]);
            }}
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

          <CascadingFilterSelect
            label="Lokasi Asal"
            allLabel="Semua Asal"
            selectedIds={originIds}
            isDisabled={vehicleCategoryIds.length === 0}
            disabledTooltip="Pilih Jenis Kendaraan terlebih dahulu"
            onChange={(ids) => {
              setOriginIds(ids);
              setDestinationIds([]);
            }}
            fetcher={(q) =>
              getFilterOptions({
                report: "travel-allowance",
                filter: "origin",
                date_from: dateFrom,
                date_to: dateTo,
                driver_id: driverIds,
                vehicle_category_id: vehicleCategoryIds,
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
                vehicle_category_id: vehicleCategoryIds,
                origin_id: originIds,
                q,
              })
            }
          />
        </div>
      }
      tableHead={
        <TableRow>
          <TableHead>NO</TableHead>
          <TableHead>TANGGAL</TableHead>
          <TableHead>NAMA SOPIR</TableHead>
          <TableHead>NOPOL</TableHead>
          <TableHead>JENIS KENDARAAN</TableHead>
          <TableHead>NO. SJ BDS</TableHead>
          <TableHead>NAMA MATERIAL</TableHead>
          <TableHead>ASAL</TableHead>
          <TableHead>TUJUAN</TableHead>
          <TableHead>UANG JALAN</TableHead>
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
          <TableCell>{row.jenis_kendaraan ?? row.kategori_kendaraan}</TableCell>
          <TableCell>{row.no_sj_bds}</TableCell>
          <TableCell>{row.nama_material}</TableCell>
          <TableCell>{row.asal}</TableCell>
          <TableCell>{row.tujuan}</TableCell>
          <TableCell className="font-medium">{row.uang_jalan ?? row.nominal ?? "-"}</TableCell>
        </TableRow>
      ))}
      totalsRow={
        <TableRow>
          <TableCell colSpan={9} className="text-left font-bold">
            TOTAL
          </TableCell>
          <TableCell className="font-bold">
            {totals?.uang_jalan ?? totals?.nominal ?? "-"}
          </TableCell>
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
