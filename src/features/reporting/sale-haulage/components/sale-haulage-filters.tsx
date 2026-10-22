"use client";

import type { JSX } from "react";
import {
  ReportFilterGrid,
  ReportFilterRow,
} from "@/features/reporting/components/report-filter-grid";
import { CascadingFilterSelect } from "@/features/reporting/components/cascading-multi-select";
import { DateRangeFilter } from "@/features/reporting/components/date-range-filter";
import { QuantityTypeSelect } from "./quantity-type-select";
import { getFilterOptions } from "@/features/reporting/reporting-filter.api";
import type { QuantityType } from "./quantity-type-select";

type SaleHaulageFiltersProps = {
  dateFrom: string;
  setDateFrom: (d: string) => void;
  dateTo: string;
  setDateTo: (d: string) => void;
  customerIds: string[];
  setCustomerIds: (ids: string[]) => void;
  originIds: string[];
  setOriginIds: (ids: string[]) => void;
  destinationIds: string[];
  setDestinationIds: (ids: string[]) => void;
  vehicleCategoryIds: string[];
  setVehicleCategoryIds: (ids: string[]) => void;
  quantityType: QuantityType;
  setQuantityType: (t: QuantityType) => void;
  setPage: (n: number) => void;
};

export function SaleHaulageFilters({
  dateFrom,
  setDateFrom,
  dateTo,
  setDateTo,
  customerIds,
  setCustomerIds,
  originIds,
  setOriginIds,
  destinationIds,
  setDestinationIds,
  vehicleCategoryIds,
  setVehicleCategoryIds,
  quantityType,
  setQuantityType,
  setPage,
}: SaleHaulageFiltersProps): JSX.Element {
  return (
    <ReportFilterGrid>
      {/* Row 1: Tanggal | Nama Pelanggan | Lokasi Asal */}
      <ReportFilterRow>
        <DateRangeFilter
          label="Tanggal"
          dateFrom={dateFrom}
          dateTo={dateTo}
          onDateChange={(from, to) => {
            setDateFrom(from);
            setDateTo(to);
            setCustomerIds([]);
            setOriginIds([]);
            setDestinationIds([]);
            setVehicleCategoryIds([]);
            setQuantityType("all");
            setPage(1);
          }}
        />

        <CascadingFilterSelect
          layout="table"
          label="Nama Pelanggan"
          allLabel="Semua Pelanggan"
          selectedIds={customerIds}
          onChange={setCustomerIds}
          fetcher={(q) =>
            getFilterOptions({
              report: "sale-haulage",
              filter: "customer",
              date_from: dateFrom,
              date_to: dateTo,
              q,
            })
          }
        />

        <CascadingFilterSelect
          layout="table"
          label="Lokasi Asal"
          allLabel="Semua Asal"
          selectedIds={originIds}
          isDisabled={customerIds.length === 0}
          disabledTooltip="Pilih Pelanggan terlebih dahulu"
          onChange={setOriginIds}
          fetcher={(q) =>
            getFilterOptions({
              report: "sale-haulage",
              filter: "origin",
              date_from: dateFrom,
              date_to: dateTo,
              customer_id: customerIds,
              q,
            })
          }
        />
      </ReportFilterRow>

      {/* Row 2: Lokasi Tujuan | Jenis Kendaraan | Jenis Kuantitas */}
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
              report: "sale-haulage",
              filter: "destination",
              date_from: dateFrom,
              date_to: dateTo,
              customer_id: customerIds,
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
              report: "sale-haulage",
              filter: "vehicle_category",
              date_from: dateFrom,
              date_to: dateTo,
              customer_id: customerIds,
              origin_id: originIds,
              destination_id: destinationIds,
              q,
            })
          }
        />

        <QuantityTypeSelect
          value={quantityType}
          isDisabled={vehicleCategoryIds.length === 0}
          disabledTooltip="Pilih Jenis Kendaraan terlebih dahulu"
          onChange={setQuantityType}
        />
      </ReportFilterRow>
    </ReportFilterGrid>
  );
}
