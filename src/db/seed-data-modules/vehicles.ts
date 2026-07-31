export type { VehicleSeedData } from "./vehicles-types";

import type { VehicleSeedData } from "./vehicles-types";
import { seedVehicles01 } from "./vehicles-impl/vehicles-01";
import { seedVehicles02 } from "./vehicles-impl/vehicles-02";
import { seedVehicles03 } from "./vehicles-impl/vehicles-03";

export const seedVehicles: VehicleSeedData[] = [
  ...seedVehicles01,
  ...seedVehicles02,
  ...seedVehicles03,
];
