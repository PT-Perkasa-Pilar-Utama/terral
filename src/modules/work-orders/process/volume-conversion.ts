import { ValidationError } from "@/lib/errors";

export type ComputedVolumes = {
  loadingVolumeM3: number;
  unloadingVolumeM3: number;
  volumeDifferenceTons: number;
  volumeDifferenceM3: number;
};

/**
 * Rounds a number to a specified number of decimal places.
 */
function roundTo(value: number, decimals: number): number {
  const factor = Math.pow(10, decimals);
  return Math.round(value * factor) / factor;
}

/**
 * Implements volume conversion logic:
 * - Ton to m3 using density
 * - Calculates volume differences
 * All results are rounded to 3 decimal places to match DB schema precision.
 *
 * Density is a ratio between Tonase and Kubikasi: m3 per ton = density_m3 / density_tons.
 *
 * Formulas:
 * - loading_volume_m3      = loading_volume_tons * density_m3 / density_tons
 * - unloading_volume_m3    = unloading_volume_tons * density_m3 / density_tons
 * - volume_difference_tons = unloading_volume_tons - loading_volume_tons
 * - volume_difference_m3   = (unloading_volume_tons - loading_volume_tons) * density_m3 / density_tons
 */
export function calculateVolumeConversion(
  loadingTons: number,
  unloadingTons: number,
  densityTons: number,
  densityM3: number,
): ComputedVolumes {
  if (densityTons <= 0 || densityM3 <= 0) {
    throw new ValidationError("Density harus lebih besar dari 0", [
      {
        field: densityTons <= 0 ? "density_tons" : "density_m3",
        message: "Density harus lebih besar dari 0",
      },
    ]);
  }

  if (loadingTons < 0) {
    throw new ValidationError("Volume loading tidak boleh negatif", [
      {
        field: "loading_volume_tons",
        message: "Volume loading tidak boleh negatif",
      },
    ]);
  }

  if (unloadingTons < 0) {
    throw new ValidationError("Volume unloading tidak boleh negatif", [
      {
        field: "unloading_volume_tons",
        message: "Volume unloading tidak boleh negatif",
      },
    ]);
  }

  const m3PerTon = densityM3 / densityTons;
  const loadingVolumeM3 = roundTo(loadingTons * m3PerTon, 3);
  const unloadingVolumeM3 = roundTo(unloadingTons * m3PerTon, 3);
  const volumeDifferenceTons = roundTo(unloadingTons - loadingTons, 3);
  const volumeDifferenceM3 = roundTo(volumeDifferenceTons * m3PerTon, 3);

  return {
    loadingVolumeM3,
    unloadingVolumeM3,
    volumeDifferenceTons,
    volumeDifferenceM3,
  };
}
