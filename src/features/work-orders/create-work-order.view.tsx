"use client";

import type { JSX } from "react";
import { useCreateWorkOrderPresenter } from "./create-work-order.presenter";
import { Input } from "@/components/input";
import { Select } from "@/components/dropdown";
import { PageHeader } from "@/components/page-header";
import { SpkActionButtons } from "@/components/work-orders/spk-action-buttons";

export function CreateWorkOrderView(): JSX.Element {
  const {
    form,
    isSubmitting,
    handleSave,
    handleSend,
    handlePrint,
    canSave,
    canSend,
    canPrint,
    savedOnce,
    sentOnce,
  } = useCreateWorkOrderPresenter();

  const jenisOrder = form.watch("order_type");
  const isTruckingOnly = jenisOrder === "trucking_only";
  const hasTravelAllowance = form.watch("has_travel_allowance");

  return (
    <div className="flex-1 flex flex-col relative bg-gray-50/30 min-h-screen">
      <PageHeader parentTitle="WORK ORDER MANAGEMENT (SPK)" title="CREATE SPK" />

      <div className="p-4 sm:p-6 max-w-7xl mx-auto w-full">
        <p className="text-gray-500 text-xs sm:text-sm mb-6">
          Please fill out the form below to start creating a work order.
        </p>
        <form>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-x-12 gap-y-5">
            <div className="space-y-5">
              <Input
                layout="horizontal"
                type="date"
                label="Tanggal Order"
                {...form.register("order_date")}
                error={form.formState.errors.order_date?.message}
              />

              <Select
                layout="horizontal"
                label="Jenis Order"
                {...form.register("order_type")}
                error={form.formState.errors.order_type?.message}
                options={[
                  { label: "Trucking Only", value: "trucking_only" },
                  { label: "Trucking & Material", value: "trucking_material" },
                ]}
              />

              {/* TODO(FE-S1-09): replace with <AutocompleteField resource="customers" /> blocked on FE-S1-09 */}
              <Input
                layout="horizontal"
                label="Nama Pelanggan"
                placeholder="Ketik di sini..."
                {...form.register("customer_id")}
                error={form.formState.errors.customer_id?.message}
              />

              {/* TODO(FE-S1-09): replace with <AutocompleteField resource="locations" /> blocked on FE-S1-09 */}
              <Input
                layout="horizontal"
                label="Lokasi Asal"
                placeholder="Ketik di sini..."
                {...form.register("origin_location_id")}
                error={form.formState.errors.origin_location_id?.message}
              />

              {/* TODO(FE-S1-09): replace with <AutocompleteField resource="locations" /> blocked on FE-S1-09 */}
              <Input
                layout="horizontal"
                label="Lokasi Tujuan"
                placeholder="Ketik di sini..."
                {...form.register("destination_location_id")}
                error={form.formState.errors.destination_location_id?.message}
              />

              {/* TODO(FE-S1-09): replace with <AutocompleteField resource="materials" /> blocked on FE-S1-09 */}
              <Input
                layout="horizontal"
                label={
                  <span className="flex items-center gap-1.5">
                    Nama Material
                    {isTruckingOnly && (
                      <span className="text-xs text-gray-400 font-normal whitespace-nowrap">
                        (optional)
                      </span>
                    )}
                  </span>
                }
                placeholder="Ketik di sini..."
                {...form.register("material_id")}
                error={form.formState.errors.material_id?.message}
              />
            </div>

            <div className="space-y-5">
              <Select
                layout="horizontal"
                label="Jenis Kendaraan"
                {...form.register("vehicle_type")}
                error={form.formState.errors.vehicle_type?.message}
                options={[
                  { label: "Internal", value: "internal" },
                  { label: "External", value: "external" },
                ]}
              />

              {/* TODO(FE-S1-09): replace with <AutocompleteField resource="vehicles" /> blocked on FE-S1-09 */}
              <Input
                layout="horizontal"
                label="Nopol Kendaraan"
                placeholder="Ketik di sini..."
                {...form.register("vehicle_id")}
                error={form.formState.errors.vehicle_id?.message}
              />

              {/* TODO(FE-S1-09): replace with <AutocompleteField resource="drivers" /> blocked on FE-S1-09 */}
              <Input
                layout="horizontal"
                label="Nama Sopir"
                placeholder="Ketik di sini..."
                {...form.register("driver_id")}
                error={form.formState.errors.driver_id?.message}
              />

              <Input
                layout="horizontal"
                label="No. Surat Jalan"
                placeholder="Ketik di sini..."
                {...form.register("delivery_note_number")}
                error={form.formState.errors.delivery_note_number?.message}
              />

              <Input
                layout="horizontal"
                label={
                  <span className="flex items-center gap-1.5">
                    Nomor DO
                    {isTruckingOnly && (
                      <span className="text-xs text-gray-400 font-normal whitespace-nowrap">
                        (optional)
                      </span>
                    )}
                  </span>
                }
                placeholder="Ketik di sini..."
                {...form.register("delivery_order_number")}
                error={form.formState.errors.delivery_order_number?.message}
              />

              <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-4 w-full">
                <div className="text-sm text-gray-700 sm:w-52 sm:shrink-0 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      form.setValue("has_travel_allowance", !hasTravelAllowance, {
                        shouldDirty: true,
                        shouldValidate: true,
                      })
                    }
                    className={`w-5 h-5 rounded-md border-2 flex items-center justify-center transition-all shrink-0 ${
                      hasTravelAllowance ? "border-red-500 bg-white" : "border-gray-300 bg-white"
                    }`}
                  >
                    {hasTravelAllowance && (
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
                        <path
                          d="M5 12.5L10 17L19 7"
                          stroke="#EF4444"
                          strokeWidth="3"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    )}
                  </button>
                  <span className="text-gray-700 whitespace-nowrap">Uang jalan dimuka</span>
                  <span className="text-xs text-gray-400 whitespace-nowrap font-normal">
                    (optional)
                  </span>
                </div>

                <div className="flex-1 min-w-0">
                  <input
                    type="text"
                    placeholder="Nominal uang jalan"
                    disabled={!hasTravelAllowance}
                    value=""
                    readOnly
                    className={`w-full border rounded px-3 py-2 text-sm placeholder-gray-400 focus:outline-none transition-colors ${
                      !hasTravelAllowance
                        ? "bg-gray-100 text-gray-400 border-gray-300 cursor-not-allowed"
                        : "bg-gray-50 text-gray-700 border-gray-300 cursor-default"
                    }`}
                  />
                </div>
              </div>
            </div>
          </div>

          <SpkActionButtons
            savedOnce={savedOnce}
            sentOnce={sentOnce}
            canSave={canSave}
            canSend={canSend}
            canPrint={canPrint}
            isSubmitting={isSubmitting}
            onSave={handleSave}
            onSend={handleSend}
            onPrint={handlePrint}
          />
        </form>
      </div>
    </div>
  );
}
