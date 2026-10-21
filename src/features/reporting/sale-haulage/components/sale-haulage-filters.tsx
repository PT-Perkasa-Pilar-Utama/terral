"use client";

import type { JSX } from "react";
import { CascadingFilterSelect } from "../../components/cascading-multi-select";
import { QuantityTypeSelect } from "./quantity-type-select";
import { getFilterOptions } from "../../reporting-filter.api";
import { Input } from "@/components/input";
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
}: SaleHaulageFiltersProps): JSX.Element {
  return (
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
          setOriginIds([]);
          setDestinationIds([]);
          setVehicleCategoryIds([]);
          setQuantityType("all");
        }}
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
        label="Lokasi Asal"
        allLabel="Semua Asal"
        selectedIds={originIds}
        isDisabled={customerIds.length === 0}
        disabledTooltip="Pilih Pelanggan terlebih dahulu"
        onChange={(ids) => {
          setOriginIds(ids);
          setDestinationIds([]);
          setVehicleCategoryIds([]);
          setQuantityType("all");
        }}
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

      <CascadingFilterSelect
        label="Lokasi Tujuan"
        allLabel="Semua Tujuan"
        selectedIds={destinationIds}
        isDisabled={originIds.length === 0}
        disabledTooltip="Pilih Lokasi Asal terlebih dahulu"
        onChange={(ids) => {
          setDestinationIds(ids);
          setVehicleCategoryIds([]);
          setQuantityType("all");
        }}
        fetcher={(q) =>
          getFilterOptions({
            report: "sale-haulage",
            filter: "destination",
            date_from: dateFrom,
            date_to: dateTo,
            customer_id: customerIds,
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
        onChange={(ids) => {
          setVehicleCategoryIds(ids);
          setQuantityType("all");
        }}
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
        onChange={setQuantityType}
      />
    </div>
  );
}
