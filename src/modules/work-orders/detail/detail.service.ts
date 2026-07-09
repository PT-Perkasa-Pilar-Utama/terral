import {
  findWorkOrderDetailById,
  findWorkOrderAttachments,
  findVoucherRedemptionsByWorkOrderId,
} from "../work-orders.repository";
import { NotFoundError } from "@/lib/errors";
import { presignedGetUrl } from "@/lib/s3";
import type { WorkOrderDetail } from "../work-orders.schema";

const toIsoString = (d: Date | null | undefined): string | null => {
  return d ? d.toISOString() : null;
};

export async function detailService(workOrderId: string): Promise<WorkOrderDetail> {
  // 1. Fetch from repository layer (F1 compliant)
  const row = await findWorkOrderDetailById(workOrderId);
  if (!row) {
    throw new NotFoundError("Surat Perintah Kerja tidak ditemukan");
  }

  // 2. Fetch attachments from repository layer (F1 compliant)
  const attachmentsList = await findWorkOrderAttachments(workOrderId);

  const mappedAttachments = attachmentsList.map((att) => ({
    id: att.id,
    category: att.category,
    original_name: att.originalName,
    version: att.version,
    uploaded_at: att.uploadedAt ? att.uploadedAt.toISOString() : "",
    download_url: presignedGetUrl(att.storedKey),
  }));

  const travelAllowance = Math.round(parseFloat(row.travelAllowanceAmount));

  const additionalV = row.additionalVoucher;
  const additionalTravelAllowance =
    additionalV && additionalV.amount !== null ? Math.round(parseFloat(additionalV.amount)) : 0;
  const totalTravelAllowance = travelAllowance + additionalTravelAllowance;

  const primaryV = row.primaryVoucher;
  const primaryVoucherData = primaryV
    ? {
        id: primaryV.id,
        status: primaryV.status, // already pre-narrowed by repository shape (F2 compliant)
        reprint_count: primaryV.reprintCount,
        issued_at: primaryV.issuedAt ? primaryV.issuedAt.toISOString() : "",
        redeemed_at: toIsoString(primaryV.redeemedAt),
      }
    : null;

  const additionalVoucherData = additionalV
    ? {
        id: additionalV.id,
        status: additionalV.status, // already pre-narrowed by repository shape (F2 compliant)
        amount: Math.round(parseFloat(additionalV.amount ?? "0")),
        issued_at: additionalV.issuedAt ? additionalV.issuedAt.toISOString() : "",
        redeemed_at: toIsoString(additionalV.redeemedAt),
      }
    : null;

  const vol = row.volume;
  const volumeData = vol
    ? {
        completion_date: vol.completionDate ?? "",
        volume_unit: vol.volumeUnit ?? "",
        density_tons: parseFloat(vol.densityTons ?? "0"),
        density_m3: parseFloat(vol.densityM3 ?? "0"),
        loading_volume_tons: parseFloat(vol.loadingVolumeTons ?? "0"),
        unloading_volume_tons: parseFloat(vol.unloadingVolumeTons ?? "0"),
        loading_volume_m3: parseFloat(vol.loadingVolumeM3 ?? "0"),
        unloading_volume_m3: parseFloat(vol.unloadingVolumeM3 ?? "0"),
        volume_difference_tons: parseFloat(vol.volumeDifferenceTons ?? "0"),
        volume_difference_m3: parseFloat(vol.volumeDifferenceM3 ?? "0"),
      }
    : null;

  const materialData = row.material
    ? {
        id: row.material.id,
        code: row.material.code,
        name: row.material.name,
      }
    : null;

  const redemptions = await findVoucherRedemptionsByWorkOrderId(workOrderId);

  // total_vouchers_count: sum of reprint_count + 1 for each voucher (active, invalidated, redeemed)
  let totalVouchersCount = 0;
  for (const r of redemptions) {
    totalVouchersCount += r.reprintCount + 1;
  }

  const totalRedemptionsCount = redemptions.filter((r) => r.status === "redeemed").length;
  const totalRedeemedAmount = redemptions
    .filter((r) => r.status === "redeemed")
    .reduce((sum, r) => sum + Math.round(parseFloat(r.amount)), 0);

  const mappedRedemptions = (() => {
    const additionalVouchersAsc = [...redemptions]
      .filter((r) => r.type === "additional")
      .sort((a, b) => a.issuedAt.getTime() - b.issuedAt.getTime());

    return redemptions.map((r) => {
      let voucherNumber = `V-${r.workOrderNumber}`;
      if (r.type === "additional") {
        const idx = additionalVouchersAsc.findIndex((v) => v.id === r.id);
        if (idx !== -1) {
          voucherNumber = `V-${r.workOrderNumber}-T${idx + 1}`;
        }
      }

      return {
        id: r.id,
        type: r.type,
        voucher_number: voucherNumber,
        amount: Math.round(parseFloat(r.amount)),
        reprint_count: r.reprintCount,
        issued_at: r.issuedAt.toISOString(),
        status: r.status,
        redeemed_at: toIsoString(r.redeemedAt),
        received_by_name: r.receivedByName,
        redeemed_by_name: r.redeemedByName,
      };
    });
  })();

  return {
    id: row.id,
    work_order_number: row.workOrderNumber,
    display_number: row.displayNumber,
    status: row.status, // already pre-narrowed by repository shape (F2 compliant)
    order_date: row.orderDate,
    order_type: row.orderType, // already pre-narrowed by repository shape (F2 compliant)
    customer: {
      id: row.customer.id,
      code: row.customer.code,
      name: row.customer.name,
    },
    material: materialData,
    origin_location: {
      id: row.originLocation.id,
      name: row.originLocation.name,
    },
    destination_location: {
      id: row.destinationLocation.id,
      name: row.destinationLocation.name,
    },
    vehicle_type: row.vehicleType, // already pre-narrowed by repository shape (F2 compliant)
    vehicle: {
      id: row.vehicle.id,
      plate_number: row.vehicle.plateNumber,
    },
    driver: {
      id: row.driver.id,
      name: row.driver.name,
    },
    delivery_note_number: row.deliveryNoteNumber,
    delivery_order_number: row.deliveryOrderNumber,
    has_travel_allowance: row.hasTravelAllowance,
    travel_allowance_amount: travelAllowance,
    additional_travel_allowance_amount: additionalTravelAllowance,
    total_travel_allowance_amount: totalTravelAllowance,
    created_at: row.createdAt.toISOString(),
    updated_at: toIsoString(row.updatedAt),
    completed_at: toIsoString(row.completedAt),
    primary_voucher: primaryVoucherData,
    additional_voucher: additionalVoucherData,
    volume: volumeData,
    attachments: mappedAttachments,
    voucher_redemptions: mappedRedemptions,
    total_vouchers_count: totalVouchersCount,
    total_redemptions_count: totalRedemptionsCount,
    total_redeemed_amount: totalRedeemedAmount,
  };
}
