import { SUPPLIER } from "./constants";
import type { VehicleRef } from "./types";

// External vehicles are created by this script (one per supplier/category pair
// the scenarios need) so the data does not depend on which rows vehicles-02/03
// happen to contain. Plates are unique and carry the QA marker.
function qaVehicle(plate: string, category: string, supplierCode: string): VehicleRef {
  return { plate, type: "external", category, supplierCode, createdByScript: true };
}

export const VEH = {
  yiDtt: qaVehicle("QA 101 RPT", "DTT", SUPPLIER.yi),
  yiGearbox: qaVehicle("QA 102 RPT", "DTT GEARBOX", SUPPLIER.yi),
  bbsrDtt: qaVehicle("QA 103 RPT", "DTT", SUPPLIER.bbsr),
  ttmEngkel: qaVehicle("QA 104 RPT", "DT ENGKEL", SUPPLIER.ttm),
  mssGenjo: qaVehicle("QA 105 RPT", "DTT GENJO", SUPPLIER.mss),
  // Internal vehicles already exist in vehicles-01.ts (seed-dev).
  internalBu: {
    plate: "B 9567 SYL",
    type: "internal",
    category: "DTT BU",
    supplierCode: null,
    createdByScript: false,
  },
  internalCdd: {
    plate: "F 8029 AE",
    type: "internal",
    category: "DT CDD",
    supplierCode: null,
    createdByScript: false,
  },
} satisfies Record<string, VehicleRef>;

export const ALL_VEHICLES: VehicleRef[] = Object.values(VEH);
