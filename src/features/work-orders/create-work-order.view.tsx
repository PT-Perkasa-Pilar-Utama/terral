"use client";

import type { JSX } from "react";
import { Controller } from "react-hook-form";
import { Loader2 } from "lucide-react";
import { useCreateWorkOrderPresenter } from "./create-work-order.presenter";
import { Input } from "@/components/input";
import { Select } from "@/components/dropdown";
import { PageHeader } from "@/components/page-header";
import SpkActionButtons from "@/components/work-orders/spk-action-buttons";
import { AutocompleteField } from "@/components/forms/autocomplete-field";

export function CreateWorkOrderView(): JSX.Element {
  const {
    form,
    isSubmitting,
    isMounted,
    handleSave,
    handleSend,
    handlePrint,
    canSave,
    canSend,
    canPrint,
    savedOnce,
    sentOnce,
    isTruckingOnly,
    hasTravelAllowance,
    allowanceAmount,
    isLoadingAllowance,
  } = useCreateWorkOrderPresenter();

  return (
    <div className="flex-1 flex flex-col relative bg-gray-50/30 min-h-screen">
      <PageHeader
        parentTitle="WORK ORDER MANAGEMENT (SPK)"
        title="CREATE SPK"
      />

      <div className="p-4 sm:p-6 max-w-7xl mx-auto w-full">
        <p className="text-gray-500 text-xs sm:text-sm mb-6">
          Lengkapi formulir di bawah ini untuk membuat SPK baru.
        </p>

        {!isMounted ? (
          <div className="flex items-center justify-center p-12">
            <Loader2 className="animate-spin text-gray-400" size={32} />
          </div>
        ) : (
          <form>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-x-12 gap-y-5">
              <div className="space-y-5">
                <Input
                  layout="horizontal"
                  type="date"
                  label="Tanggal Order"
                  mandatory={true}
                  {...form.register("order_date")}
                  error={form.formState.errors.order_date?.message}
                />

                <Select
                  layout="horizontal"
                  label="Jenis Order"
                  mandatory={true}
                  {...form.register("order_type")}
                  error={form.formState.errors.order_type?.message}
                  options={[
                    { label: "Trucking Only", value: "trucking_only" },
                    {
                      label: "Trucking & Material",
                      value: "trucking_material",
                    },
                  ]}
                />

                <Controller
                  name="customer_id"
                  control={form.control}
                  render={({ field }) => (
                    <AutocompleteField
                      layout="horizontal"
                      label="Nama Pelanggan"
                      resource="customers"
                      value={field.value ?? ""}
                      onChange={(id) => field.onChange(id || undefined)}
                      error={
                        form.formState.errors.customer_id
                          ? "Wajib dipilih dari daftar"
                          : undefined
                      }
                      mandatory={true}
                    />
                  )}
                />

                <Controller
                  name="origin_location_id"
                  control={form.control}
                  render={({ field }) => (
                    <AutocompleteField
                      layout="horizontal"
                      label="Lokasi Asal"
                      resource="locations"
                      filter={{ type: "origin,bidirectional" }}
                      value={field.value ?? ""}
                      onChange={(id) => field.onChange(id || undefined)}
                      error={
                        form.formState.errors.origin_location_id
                          ? "Wajib dipilih dari daftar"
                          : undefined
                      }
                      mandatory={true}
                    />
                  )}
                />

                <Controller
                  name="destination_location_id"
                  control={form.control}
                  render={({ field }) => (
                    <AutocompleteField
                      layout="horizontal"
                      label="Lokasi Tujuan"
                      resource="locations"
                      filter={{ type: "destination,bidirectional" }}
                      value={field.value ?? ""}
                      onChange={(id) => field.onChange(id || undefined)}
                      error={
                        form.formState.errors.destination_location_id
                          ? "Wajib dipilih dari daftar"
                          : undefined
                      }
                      mandatory={true}
                    />
                  )}
                />

                <Controller
                  name="material_id"
                  control={form.control}
                  render={({ field }) => (
                    <AutocompleteField
                      layout="horizontal"
                      label={
                        <>
                          Nama Material
                          {isTruckingOnly && (
                            <span className="text-xs text-gray-400 font-normal whitespace-nowrap ml-1.5">
                              (optional)
                            </span>
                          )}
                        </>
                      }
                      resource="materials"
                      value={field.value ?? ""}
                      onChange={(id) => field.onChange(id || undefined)}
                      error={
                        form.formState.errors.material_id
                          ? "Wajib dipilih dari daftar"
                          : undefined
                      }
                      mandatory={!isTruckingOnly}
                    />
                  )}
                />
              </div>

              <div className="space-y-5">
                <Select
                  layout="horizontal"
                  label="Jenis Kendaraan"
                  mandatory={true}
                  {...form.register("vehicle_type")}
                  error={form.formState.errors.vehicle_type?.message}
                  options={[
                    { label: "Internal", value: "internal" },
                    { label: "External", value: "external" },
                  ]}
                />

                <Controller
                  name="vehicle_id"
                  control={form.control}
                  render={({ field }) => (
                    <AutocompleteField
                      layout="horizontal"
                      label="Nopol Kendaraan"
                      resource="vehicles"
                      displayKey="plate_number"
                      value={field.value ?? ""}
                      onChange={(id) => field.onChange(id || undefined)}
                      error={
                        form.formState.errors.vehicle_id
                          ? "Wajib dipilih dari daftar"
                          : undefined
                      }
                      mandatory={true}
                    />
                  )}
                />

                <Controller
                  name="driver_id"
                  control={form.control}
                  render={({ field }) => (
                    <AutocompleteField
                      layout="horizontal"
                      label="Nama Sopir"
                      resource="drivers"
                      value={field.value ?? ""}
                      onChange={(id) => field.onChange(id || undefined)}
                      error={
                        form.formState.errors.driver_id
                          ? "Wajib dipilih dari daftar"
                          : undefined
                      }
                      mandatory={true}
                    />
                  )}
                />

                <Input
                  layout="horizontal"
                  label="No. Surat Jalan"
                  placeholder="Ketik di sini..."
                  mandatory={true}
                  {...form.register("delivery_note_number")}
                  error={form.formState.errors.delivery_note_number?.message}
                />

                <Input
                  layout="horizontal"
                  label={
                    <>
                      Nomor DO
                      {isTruckingOnly && (
                        <span className="text-xs text-gray-400 font-normal whitespace-nowrap ml-1.5">
                          (optional)
                        </span>
                      )}
                    </>
                  }
                  placeholder="Ketik di sini..."
                  mandatory={!isTruckingOnly}
                  {...form.register("delivery_order_number")}
                  error={form.formState.errors.delivery_order_number?.message}
                />

                <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-4 w-full">
                  <div className="text-sm text-gray-700 sm:w-52 sm:shrink-0 flex items-center gap-2">
                    <input
                      type="checkbox"
                      aria-label="Uang Jalan Dimuka"
                      checked={hasTravelAllowance}
                      className="w-5 h-5 accent-red-600 cursor-pointer rounded border-gray-300 shrink-0"
                      {...form.register("has_travel_allowance")}
                    />

                    <span className="text-gray-700 whitespace-nowrap">
                      Uang Jalan Dimuka
                    </span>
                    <span className="text-xs text-gray-400 whitespace-nowrap font-normal">
                      (optional)
                    </span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <input
                      type="text"
                      placeholder={
                        isLoadingAllowance
                          ? "Menghitung..."
                          : "Nominal uang jalan"
                      }
                      disabled={!hasTravelAllowance}
                      value={
                        hasTravelAllowance && allowanceAmount !== null
                          ? `Rp ${allowanceAmount.toLocaleString("id-ID")}`
                          : ""
                      }
                      aria-label="Nominal uang jalan"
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
        )}
      </div>
    </div>
  );
}
