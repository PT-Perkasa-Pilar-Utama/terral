"use client";

import type { JSX } from "react";
import { usePurchaseHaulagePresenter } from "./purchase-haulage.presenter";
import { ReportPageShell } from "../components/report-page-shell";
import { CascadingFilterSelect } from "@/features/reporting/components/cascading-multi-select";
import { getFilterOptions } from "@/features/reporting/reporting-filter.api";
import { Input } from "@/components/input";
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
        </div>
      }
      tableHead={
        <TableRow>
          <TableHead>NO</TableHead>
          <TableHead>TANGGAL</TableHead>
          <TableHead>NAMA PEMASOK</TableHead>
          <TableHead>ASAL</TableHead>
          <TableHead>TUJUAN</TableHead>
          <TableHead>NO. SJ BDS</TableHead>
          <TableHead>NOPOL</TableHead>
          <TableHead>NAMA MATERIAL</TableHead>
          <TableHead>QTY (TON)</TableHead>
          <TableHead>QTY (M3)</TableHead>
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
