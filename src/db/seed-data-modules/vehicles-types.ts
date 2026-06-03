export type VehicleSeedData = {
  plateNumber: string;
  vehicleType: "internal" | "external";
  vehicleCategory: string;
  capacity: string | null;
  length: number | null;
  width: number | null;
  height: number | null;
  volume: string | null;
  supplierId: string | null;
};
