"use client";

import type { JSX } from "react";
import { useSaleMaterialPresenter } from "./sale-material.presenter";
import { ReportPageShell } from "../components/report-page-shell";
import { CascadingFilterSelect } from "../components/cascading-multi-select";
import { getFilterOptions } from "../reporting-filter.api";
import { Input } from "@/components/input";
import Pagination from "@/components/data-table/pagination";
import { TableRow, TableHead, TableCell } from "@/components/table";

export default function SaleMaterialView(): JSX.Element {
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
    customerIds,
    setCustomerIds,
    vehicleCategoryIds,
    setVehicleCategoryIds,
    materialIds,
    setMaterialIds,
    handleExport,
    hasActiveFilters,
  } = useSaleMaterialPresenter();

  return (
    <ReportPageShell
      title="REKAPITULASI PENJUALAN MATERIAL"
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
            label="Nama Pelanggan"
            allLabel="Semua Pelanggan"
            selectedIds={customerIds}
            onChange={(ids) => {
              setCustomerIds(ids);
              setVehicleCategoryIds([]);
              setMaterialIds([]);
            }}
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
            label="Jenis Kendaraan"
            allLabel="Semua Jenis Kendaraan"
            selectedIds={vehicleCategoryIds}
            isDisabled={customerIds.length === 0}
            disabledTooltip="Pilih Pelanggan terlebih dahulu"
            onChange={(ids) => {
              setVehicleCategoryIds(ids);
              setMaterialIds([]);
            }}
            fetcher={(q) =>
              getFilterOptions({
                report: "sale-material",
                filter: "vehicle_category",
                date_from: dateFrom,
                date_to: dateTo,
                customer_id: customerIds,
                q,
              })
            }
          />

          <CascadingFilterSelect
            label="Nama Material"
            allLabel="Semua Material"
            selectedIds={materialIds}
            isDisabled={vehicleCategoryIds.length === 0}
            disabledTooltip="Pilih Jenis Kendaraan terlebih dahulu"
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
        </div>
      }
      tableHead={
        <TableRow>
          <TableHead>NO</TableHead>
          <TableHead>TANGGAL</TableHead>
          <TableHead>NAMA PELANGGAN</TableHead>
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
          <TableCell>{row.nama_pelanggan}</TableCell>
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
          <TableCell colSpan={6} className="text-left font-bold">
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
