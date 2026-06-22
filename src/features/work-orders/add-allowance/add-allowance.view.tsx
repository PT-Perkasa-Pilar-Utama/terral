"use client";

import type { JSX } from "react";
import { useAddAllowancePresenter } from "./add-allowance.presenter";
import { PageContainer } from "@/components/page-container";
import { PageHeader } from "@/components/page-header";
import { PageContent } from "@/components/page-content";
import Button from "@/components/button";
import { Loader2, ChevronDown } from "lucide-react";

const ReadOnlyDropdown = ({
  label,
  value,
  optional = false,
}: {
  label: string;
  value: string;
  optional?: boolean;
}) => (
  <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-4 w-full mb-4">
    <label className="text-sm text-gray-700 sm:w-48 sm:shrink-0">
      {label} {optional && <span className="text-gray-400 text-xs font-normal">(optional)</span>}
    </label>
    <div className="flex-1 min-w-0 relative">
      <input
        type="text"
        disabled
        value={value}
        className="w-full border border-gray-200 rounded px-3 py-2 text-sm bg-gray-100 text-gray-500 cursor-not-allowed pr-8"
      />
      <ChevronDown
        size={16}
        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"
      />
    </div>
  </div>
);

const ReadOnlyInput = ({
  label,
  value,
  optional = false,
}: {
  label: string;
  value: string;
  optional?: boolean;
}) => (
  <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-4 w-full mb-4">
    <label className="text-sm text-gray-700 sm:w-48 sm:shrink-0">
      {label} {optional && <span className="text-gray-400 text-xs font-normal">(optional)</span>}
    </label>
    <div className="flex-1 min-w-0">
      <input
        type="text"
        disabled
        value={value}
        className="w-full border border-gray-200 rounded px-3 py-2 text-sm bg-gray-100 text-gray-500 cursor-not-allowed"
      />
    </div>
  </div>
);

export default function AddAllowanceView({ spkId }: { spkId: string }): JSX.Element {
  const {
    spkData,
    isLoading,
    formattedAdditionalAmount,
    handleAmountChange,
    handleSimpan,
    handleKirim,
    handleBack,
    isSimpanActive,
    isKirimActive,
    isSubmitting,
    isPrimaryAllowanceRedeemed,
  } = useAddAllowancePresenter(spkId);

  if (isLoading || !spkData) {
    return (
      <PageContainer>
        <div className="flex items-center justify-center h-screen">
          <Loader2 className="w-8 h-8 animate-spin text-red-600" />
        </div>
      </PageContainer>
    );
  }

  const isTruckingMaterial = spkData.order_type === "trucking_material";
  const isInternal = spkData.vehicle_type === "internal";

  return (
    <PageContainer>
      <PageHeader
        parentTitle={spkData.work_order_number}
        title="UANG JALAN TAMBAHAN"
        onBack={handleBack}
      />

      <PageContent description="Please fill out the form below to start creating a work order.">
        <div className="bg-white p-6 rounded-md border border-gray-200 shadow-sm">
          <div className="grid grid-cols-1 md:grid-cols-2 md:gap-x-12">
            {/* Kiri */}
            <div>
              <ReadOnlyInput label="Tanggal Order" value={spkData.order_date} />
              <ReadOnlyDropdown
                label="Jenis Order"
                value={isTruckingMaterial ? "Trucking & Material" : "Trucking Only"}
              />
              <ReadOnlyDropdown label="Nama Pelanggan" value={spkData.customer.name} />
              <ReadOnlyDropdown label="Lokasi Asal" value={spkData.origin_location.name} />
              <ReadOnlyDropdown label="Lokasi Tujuan" value={spkData.destination_location.name} />
              <ReadOnlyDropdown
                label="Nama Material"
                value={spkData.material?.name || "Select"}
                optional
              />
            </div>

            {/* Kanan */}
            <div>
              <ReadOnlyDropdown
                label="Jenis Kendaraan"
                value={isInternal ? "Internal" : "External"}
              />
              <ReadOnlyDropdown label="Nopol Kendaraan" value={spkData.vehicle.plate_number} />
              <ReadOnlyDropdown label="Nama Sopir" value={spkData.driver.name} />
              <ReadOnlyInput label="No. Surat Jalan" value={spkData.delivery_note_number} />
              <ReadOnlyInput
                label="Nomor DO"
                value={spkData.delivery_order_number || "Type here"}
                optional
              />

              <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-4 w-full mb-4">
                <label className="text-sm text-gray-500 sm:w-48 sm:shrink-0 flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked
                    disabled
                    className="w-4 h-4 rounded border-gray-300 text-red-600 focus:ring-red-500 disabled:opacity-50"
                  />
                  Uang jalan dimuka{" "}
                  <span className="text-gray-400 text-xs font-normal">(optional)</span>
                </label>
                <div className="flex-1 min-w-0">
                  <input
                    type="text"
                    disabled
                    value={spkData.travel_allowance_amount.toLocaleString("id-ID")}
                    className="w-full border border-gray-200 rounded px-3 py-2 text-sm bg-gray-100 text-gray-500 cursor-not-allowed"
                  />
                </div>
              </div>

              {isPrimaryAllowanceRedeemed && (
                <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-4 w-full mb-4">
                  <label className="text-sm text-gray-700 sm:w-48 sm:shrink-0">
                    Uang jalan dimuka tambahan
                  </label>
                  <div className="flex-1 min-w-0">
                    <input
                      type="text"
                      placeholder="Masukkan nominal"
                      value={formattedAdditionalAmount}
                      onChange={(e) => handleAmountChange(e.target.value)}
                      className="w-full border border-gray-300 rounded px-3 py-2 text-sm text-gray-900 focus:outline-none focus:border-red-500 focus:ring-1 focus:ring-red-500 transition-colors"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          <hr className="my-6 border-gray-200" />

          {/* Action Buttons */}
          <div className="flex justify-end items-center gap-3">
            <Button type="button" variant="outline" onClick={handleBack}>
              Kembali
            </Button>
            <Button
              type="button"
              variant="outline"
              disabled={!isSimpanActive}
              onClick={handleSimpan}
              title={!isSimpanActive ? "Masukkan nominal terlebih dahulu" : undefined}
            >
              Simpan
            </Button>
            <Button
              type="button"
              variant="primary"
              disabled={!isKirimActive}
              onClick={handleKirim}
              title={!isKirimActive ? "Klik Simpan terlebih dahulu" : undefined}
            >
              {isSubmitting && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              Kirim
            </Button>
          </div>
        </div>
      </PageContent>
    </PageContainer>
  );
}
