import { stripDeletedSuffix } from "@/lib/utils";
import type {
  PurchaseHaulageExportDbRow,
  PurchaseMaterialExportDbRow,
  SaleMaterialExportDbRow,
  SaleHaulageExportDbRow,
  TravelAllowanceExportDbRow,
} from "./export-queries.types";

export type MappedExportResult = {
  tableRows: Record<string, string | number>[];
  totalMap: Record<string, string>;
};

export function mapPurchaseHaulageRows(rows: PurchaseHaulageExportDbRow[]): MappedExportResult {
  let sumTon = 0;
  let sumM3 = 0;
  const tableRows = rows.map((r, idx) => {
    if (r.loadingVolumeTons !== null) sumTon += Number(r.loadingVolumeTons);
    if (r.loadingVolumeM3 !== null) sumM3 += Number(r.loadingVolumeM3);
    return {
      no: idx + 1,
      tanggal: r.orderDate,
      nama_pemasok: stripDeletedSuffix(r.supplierName) || "-",
      asal: stripDeletedSuffix(r.originName) || "-",
      tujuan: stripDeletedSuffix(r.destinationName) || "-",
      no_sj_bds: r.deliveryNoteNumber,
      nopol: r.plateNumber,
      nama_material: stripDeletedSuffix(r.materialName) || "-",
      qty_ton: r.loadingVolumeTons !== null ? Number(r.loadingVolumeTons).toFixed(3) : "-",
      qty_m3: r.loadingVolumeM3 !== null ? Number(r.loadingVolumeM3).toFixed(3) : "-",
      harsat: "-",
      dpp: "-",
      ppn: "-",
      total: "-",
    };
  });

  return {
    tableRows,
    totalMap: {
      no: "Total",
      qty_ton: sumTon.toFixed(3),
      qty_m3: sumM3.toFixed(3),
      dpp: "-",
      ppn: "-",
      total: "-",
    },
  };
}

export function mapPurchaseMaterialRows(rows: PurchaseMaterialExportDbRow[]): MappedExportResult {
  let sumTon = 0;
  let sumM3 = 0;
  const tableRows = rows.map((r, idx) => {
    if (r.loadingVolumeTons !== null) sumTon += Number(r.loadingVolumeTons);
    if (r.loadingVolumeM3 !== null) sumM3 += Number(r.loadingVolumeM3);
    return {
      no: idx + 1,
      tanggal: r.orderDate,
      nama_pemasok: stripDeletedSuffix(r.originLocationName) || "-",
      no_do_bds: r.deliveryOrderNumber || "-",
      no_sj_bds: r.deliveryNoteNumber,
      nopol: r.plateNumber,
      nama_material: stripDeletedSuffix(r.materialName) || "-",
      qty_ton: r.loadingVolumeTons !== null ? Number(r.loadingVolumeTons).toFixed(3) : "-",
      qty_m3: r.loadingVolumeM3 !== null ? Number(r.loadingVolumeM3).toFixed(3) : "-",
      harsat: "-",
      dpp: "-",
      ppn: "-",
      total: "-",
    };
  });

  return {
    tableRows,
    totalMap: {
      no: "Total",
      qty_ton: sumTon.toFixed(3),
      qty_m3: sumM3.toFixed(3),
      dpp: "-",
      ppn: "-",
      total: "-",
    },
  };
}

export function mapSaleMaterialRows(rows: SaleMaterialExportDbRow[]): MappedExportResult {
  let sumTon = 0;
  let sumM3 = 0;
  const tableRows = rows.map((r, idx) => {
    if (r.loadingVolumeTons !== null) sumTon += Number(r.loadingVolumeTons);
    if (r.loadingVolumeM3 !== null) sumM3 += Number(r.loadingVolumeM3);
    return {
      no: idx + 1,
      tanggal: r.orderDate,
      nama_pelanggan: stripDeletedSuffix(r.customerName) || "-",
      no_sj_bds: r.deliveryNoteNumber,
      nopol: r.plateNumber,
      nama_material: stripDeletedSuffix(r.materialName) || "-",
      qty_ton: r.loadingVolumeTons !== null ? Number(r.loadingVolumeTons).toFixed(3) : "-",
      qty_m3: r.loadingVolumeM3 !== null ? Number(r.loadingVolumeM3).toFixed(3) : "-",
      harsat: "-",
      dpp: "-",
      ppn: "-",
      total: "-",
    };
  });

  return {
    tableRows,
    totalMap: {
      no: "Total",
      qty_ton: sumTon.toFixed(3),
      qty_m3: sumM3.toFixed(3),
      dpp: "-",
      ppn: "-",
      total: "-",
    },
  };
}

export function mapSaleHaulageRows(rows: SaleHaulageExportDbRow[]): MappedExportResult {
  let sLoadTon = 0;
  let sLoadM3 = 0;
  let sUnloadTon = 0;
  let sUnloadM3 = 0;
  let sDiffTon = 0;
  let sDiffM3 = 0;

  const tableRows = rows.map((r, idx) => {
    if (r.loadingVolumeTons !== null) sLoadTon += Number(r.loadingVolumeTons);
    if (r.loadingVolumeM3 !== null) sLoadM3 += Number(r.loadingVolumeM3);
    if (r.unloadingVolumeTons !== null) sUnloadTon += Number(r.unloadingVolumeTons);
    if (r.unloadingVolumeM3 !== null) sUnloadM3 += Number(r.unloadingVolumeM3);
    if (r.volumeDifferenceTons !== null) sDiffTon += Number(r.volumeDifferenceTons);
    if (r.volumeDifferenceM3 !== null) sDiffM3 += Number(r.volumeDifferenceM3);

    return {
      no: idx + 1,
      tanggal: r.orderDate,
      nama_pelanggan: stripDeletedSuffix(r.customerName) || "-",
      asal: stripDeletedSuffix(r.originName) || "-",
      tujuan: stripDeletedSuffix(r.destinationName) || "-",
      no_sj_bds: r.deliveryNoteNumber,
      nopol: r.plateNumber,
      nama_material: stripDeletedSuffix(r.materialName) || "-",
      qty_loading_ton: r.loadingVolumeTons !== null ? Number(r.loadingVolumeTons).toFixed(3) : "-",
      qty_loading_m3: r.loadingVolumeM3 !== null ? Number(r.loadingVolumeM3).toFixed(3) : "-",
      qty_unloading_ton:
        r.unloadingVolumeTons !== null ? Number(r.unloadingVolumeTons).toFixed(3) : "-",
      qty_unloading_m3: r.unloadingVolumeM3 !== null ? Number(r.unloadingVolumeM3).toFixed(3) : "-",
      selisih_ton:
        r.volumeDifferenceTons !== null ? Number(r.volumeDifferenceTons).toFixed(3) : "-",
      selisih_m3: r.volumeDifferenceM3 !== null ? Number(r.volumeDifferenceM3).toFixed(3) : "-",
      harsat: "-",
      dpp: "-",
      ppn: "-",
      total: "-",
    };
  });

  return {
    tableRows,
    totalMap: {
      no: "Total",
      qty_loading_ton: sLoadTon.toFixed(3),
      qty_loading_m3: sLoadM3.toFixed(3),
      qty_unloading_ton: sUnloadTon.toFixed(3),
      qty_unloading_m3: sUnloadM3.toFixed(3),
      selisih_ton: sDiffTon.toFixed(3),
      selisih_m3: sDiffM3.toFixed(3),
      dpp: "-",
      ppn: "-",
      total: "-",
    },
  };
}

export function mapTravelAllowanceRows(rows: TravelAllowanceExportDbRow[]): MappedExportResult {
  let sUangJalan = 0;
  const tableRows = rows.map((r, idx) => {
    if (r.travelAllowanceAmount !== null) sUangJalan += Number(r.travelAllowanceAmount);
    return {
      no: idx + 1,
      tanggal: r.orderDate,
      nama_sopir: stripDeletedSuffix(r.driverName) || "-",
      nopol: r.plateNumber,
      jenis_kendaraan: stripDeletedSuffix(r.vehicleCategoryName) || "-",
      no_sj_bds: r.deliveryNoteNumber,
      nama_material: stripDeletedSuffix(r.materialName) || "-",
      asal: stripDeletedSuffix(r.originName) || "-",
      tujuan: stripDeletedSuffix(r.destinationName) || "-",
      uang_jalan: Number(r.travelAllowanceAmount).toFixed(2),
    };
  });

  return {
    tableRows,
    totalMap: {
      no: "Total",
      uang_jalan: sUangJalan.toFixed(2),
    },
  };
}
