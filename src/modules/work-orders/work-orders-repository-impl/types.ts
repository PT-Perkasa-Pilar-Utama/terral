import type { db } from "@/db/client";
import type { workOrders, vouchers } from "@/db/schema";

export type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];
export type QueryClient = typeof db | Tx;

export type NewWorkOrder = typeof workOrders.$inferInsert;
export type NewVoucher = typeof vouchers.$inferInsert;

export type WorkOrderDetailRepositoryRow = {
  id: string;
  workOrderNumber: string;
  displayNumber: string | null;
  status: "ongoing" | "ready_to_process" | "done";
  orderDate: string;
  orderType: "trucking_material" | "trucking_only";
  deliveryNoteNumber: string;
  deliveryOrderNumber: string | null;
  hasTravelAllowance: boolean;
  travelAllowanceAmount: string;
  createdAt: Date;
  updatedAt: Date | null;
  completedAt: Date | null;
  vehicleType: "internal" | "external";
  customer: {
    id: string;
    code: string;
    name: string;
  };
  material: {
    id: string;
    code: string;
    name: string;
  } | null;
  originLocation: {
    id: string;
    name: string;
  };
  destinationLocation: {
    id: string;
    name: string;
  };
  vehicle: {
    id: string;
    plateNumber: string;
  };
  driver: {
    id: string;
    name: string;
  };
  primaryVoucher: {
    id: string;
    status: "active" | "invalidated" | "redeemed";
    reprintCount: number;
    qrToken: string;
    issuedAt: Date | null;
    redeemedAt: Date | null;
  } | null;
  additionalVoucher: {
    id: string;
    status: "active" | "invalidated" | "redeemed";
    amount: string | null;
    issuedAt: Date | null;
    redeemedAt: Date | null;
  } | null;
  volume: {
    completionDate: string | null;
    volumeUnit: string | null;
    densityTons: string | null;
    densityM3: string | null;
    loadingVolumeTons: string | null;
    unloadingVolumeTons: string | null;
    loadingVolumeM3: string | null;
    unloadingVolumeM3: string | null;
    volumeDifferenceTons: string | null;
    volumeDifferenceM3: string | null;
  } | null;
};

export type WorkOrderAttachmentRepositoryRow = {
  id: string;
  category:
    | "surat_jalan_perusahaan"
    | "surat_jalan_asal"
    | "surat_penjualan_asal"
    | "surat_penerimaan_tujuan"
    | "others";
  originalName: string;
  storedKey: string;
  mimeType: string;
  sizeBytes: number;
  version: number;
  uploadedAt: Date | null;
};

export type VoucherRedemptionRepositoryRow = {
  id: string;
  type: "primary" | "additional";
  amount: string;
  reprintCount: number;
  issuedAt: Date;
  status: "active" | "invalidated" | "redeemed";
  redeemedAt: Date | null;
  redeemedByName: string | null;
  workOrderNumber: string;
  receivedByName: string;
};
