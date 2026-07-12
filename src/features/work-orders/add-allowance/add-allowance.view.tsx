"use client";

import { useEffect } from "react";
import type { JSX } from "react";
import { useAddAllowancePresenter } from "./add-allowance.presenter";
import { useWorkOrderSidebar } from "@/contexts/work-order-sidebar-context";
import { PageContainer } from "@/components/page-container";
import { PageHeader } from "@/components/page-header";
import { PageContent } from "@/components/page-content";
import Button from "@/components/button";
import { Loader2, ChevronDown, Save, Send } from "lucide-react";
import { getSpkDisplayNumber } from "@/features/work-orders/routing";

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
    orderTypeLabel,
    vehicleTypeLabel,
    hasTravelAllowance,
    formattedTravelAllowanceAmount,
  } = useAddAllowancePresenter(spkId);

  const { setActiveStatus } = useWorkOrderSidebar();

  useEffect(() => {
    if (spkData) {
      setActiveStatus(spkData.status);
    }
    return () => setActiveStatus(null);
  }, [spkData, setActiveStatus]);

  if (isLoading || !spkData) {
    return (
      <PageContainer>
        <div className="flex items-center justify-center h-screen">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      </PageContainer>
    );
  }

  return (
    <PageContainer>
      <PageHeader
        parentTitle={getSpkDisplayNumber(spkData)}
        title="UANG JALAN TAMBAHAN"
        onBack={handleBack}
      />

      <PageContent description="Isi nominal uang jalan tambahan di bawah ini.">
        <div className="bg-white p-6 rounded-md border border-gray-200 shadow-sm">
          <div className="grid grid-cols-1 md:grid-cols-2 md:gap-x-12">
            {/* Kiri */}
            <div>
              <ReadOnlyInput label="Tanggal Order" value={spkData.order_date} />
              <ReadOnlyDropdown label="Jenis Order" value={orderTypeLabel} />
              <ReadOnlyDropdown label="Nama Pelanggan" value={spkData.customer.name} />
              <ReadOnlyDropdown label="Lokasi Asal" value={spkData.origin_location.name} />
              <ReadOnlyDropdown label="Lokasi Tujuan" value={spkData.destination_location.name} />
              <ReadOnlyDropdown
                label="Nama Material"
                value={spkData.material?.name || ""}
                optional
              />
            </div>

            {/* Kanan */}
            <div>
              <ReadOnlyDropdown label="Jenis Kendaraan" value={vehicleTypeLabel} />
              <ReadOnlyDropdown label="Nopol Kendaraan" value={spkData.vehicle.plate_number} />
              <ReadOnlyDropdown label="Nama Sopir" value={spkData.driver.name} />
              <ReadOnlyInput label="No. Surat Jalan" value={spkData.delivery_note_number} />
              <ReadOnlyInput
                label="Nomor DO"
                value={spkData.delivery_order_number || ""}
                optional
              />

              <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-4 w-full mb-4">
                <label className="text-sm text-gray-500 sm:w-48 sm:shrink-0 flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={hasTravelAllowance}
                    disabled
                    className="w-4 h-4 rounded border-gray-300 text-primary focus:ring-primary disabled:opacity-50"
                  />
                  Uang jalan dimuka{" "}
                  <span className="text-gray-400 text-xs font-normal">(optional)</span>
                </label>
                <div className="flex-1 min-w-0">
                  <input
                    type="text"
                    disabled
                    value={formattedTravelAllowanceAmount}
                    className="w-full border border-gray-200 rounded px-3 py-2 text-sm bg-gray-100 text-gray-500 cursor-not-allowed"
                  />
                </div>
              </div>

              {isPrimaryAllowanceRedeemed && (
                <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-4 w-full mb-4">
                  <label className="text-sm text-gray-700 sm:w-48 sm:shrink-0">
                    Uang Jalan Tambahan
                  </label>
                  <div className="flex-1 min-w-0">
                    <input
                      type="number"
                      placeholder="Masukkan nominal"
                      value={formattedAdditionalAmount}
                      onChange={(e) => handleAmountChange(e.target.value)}
                      className="w-full border border-gray-300 rounded px-3 py-2 text-sm text-gray-900 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-colors"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          <hr className="my-6 border-gray-200" />

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center justify-end gap-2.5 mt-10 w-full">
            <Button type="button" variant="outline" onClick={handleBack}>
              Batal
            </Button>

            <Button
              type="button"
              variant="primary"
              disabled={!isSimpanActive}
              onClick={handleSimpan}
              title={!isSimpanActive ? "Masukkan nominal terlebih dahulu" : undefined}
            >
              <Save size={14} />
              Simpan
            </Button>

            <Button
              type="button"
              variant="primary"
              disabled={!isKirimActive || isSubmitting}
              onClick={handleKirim}
              title={!isKirimActive ? "Simpan terlebih dahulu untuk mengirim" : undefined}
            >
              {isSubmitting ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
              {isSubmitting ? "Mengirim..." : "Kirim"}
            </Button>
          </div>
        </div>
      </PageContent>
    </PageContainer>
  );
}
