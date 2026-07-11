export type VehiclesImportServiceInput = {
  fileBuffer: Buffer;
  actorId: string;
  ipAddress: string | null;
};

export type ParsedVehicleRow = {
  rowNumber: number;
  plateNumber: string;
  vehicleType: "internal" | "external";
  vehicleCategory: string;
  capacity: string | null;
  lengthCm: number | null;
  widthCm: number | null;
  heightCm: number | null;
  volumeM3: number | null;
  supplierName: string | null;
};
