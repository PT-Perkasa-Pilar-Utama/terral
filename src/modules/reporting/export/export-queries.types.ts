export type PurchaseHaulageExportDbRow = {
  id: string | null;
  orderDate: string;
  deliveryNoteNumber: string;
  plateNumber: string;
  supplierName: string | null;
  originName: string | null;
  destinationName: string | null;
  materialName: string | null;
  loadingVolumeTons: string | null;
  loadingVolumeM3: string | null;
};

export type PurchaseMaterialExportDbRow = {
  id: string | null;
  orderDate: string;
  deliveryOrderNumber: string | null;
  deliveryNoteNumber: string;
  plateNumber: string;
  originLocationName: string | null;
  materialName: string | null;
  loadingVolumeTons: string | null;
  loadingVolumeM3: string | null;
};

export type SaleMaterialExportDbRow = {
  id: string | null;
  orderDate: string;
  deliveryNoteNumber: string;
  plateNumber: string;
  customerName: string | null;
  materialName: string | null;
  loadingVolumeTons: string | null;
  loadingVolumeM3: string | null;
};

export type SaleHaulageExportDbRow = {
  id: string | null;
  orderDate: string;
  deliveryNoteNumber: string;
  plateNumber: string;
  customerName: string | null;
  originName: string | null;
  destinationName: string | null;
  materialName: string | null;
  loadingVolumeTons: string | null;
  loadingVolumeM3: string | null;
  unloadingVolumeTons: string | null;
  unloadingVolumeM3: string | null;
  volumeDifferenceTons: string | null;
  volumeDifferenceM3: string | null;
};

export type TravelAllowanceExportDbRow = {
  id: string | null;
  orderDate: string;
  deliveryNoteNumber: string;
  plateNumber: string;
  driverName: string | null;
  vehicleCategoryName: string | null;
  originName: string | null;
  destinationName: string | null;
  materialName: string | null;
  travelAllowanceAmount: string | null;
};
