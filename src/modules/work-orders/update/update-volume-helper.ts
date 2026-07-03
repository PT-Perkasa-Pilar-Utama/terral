import type { Tx } from "../work-orders-repository-impl/types";
import { updateWorkOrderVolume } from "../work-orders.repository";
import { calculateVolumeConversion } from "../process/volume-conversion";

export type VolumePayload = {
  completion_date: string;
  volume_unit: "ton" | "m3";
  density_tons: number;
  density_m3: number;
  loading_volume_tons: number;
  unloading_volume_tons: number;
};

export type CurrentVolume = {
  completionDate: string | null;
  volumeUnit: string | null;
  densityTons: string | null;
  densityM3: string | null;
  loadingVolumeTons: string | null;
  unloadingVolumeTons: string | null;
} | null;

export async function handleVolumeUpdate(
  workOrderId: string,
  newVol: VolumePayload,
  curVol: CurrentVolume,
  beforeState: Record<string, unknown>,
  afterState: Record<string, unknown>,
  now: Date,
  tx: Tx,
): Promise<void> {
  if (
    !curVol ||
    curVol.completionDate !== newVol.completion_date ||
    curVol.volumeUnit !== newVol.volume_unit ||
    Number(curVol.densityTons) !== newVol.density_tons ||
    Number(curVol.densityM3) !== newVol.density_m3 ||
    Number(curVol.loadingVolumeTons) !== newVol.loading_volume_tons ||
    Number(curVol.unloadingVolumeTons) !== newVol.unloading_volume_tons
  ) {
    beforeState.volume = curVol
      ? {
          completion_date: curVol.completionDate,
          volume_unit: curVol.volumeUnit,
          density_tons: Number(curVol.densityTons),
          density_m3: Number(curVol.densityM3),
          loading_volume_tons: Number(curVol.loadingVolumeTons),
          unloading_volume_tons: Number(curVol.unloadingVolumeTons),
        }
      : null;
    afterState.volume = newVol;

    const conversions = calculateVolumeConversion(
      newVol.loading_volume_tons,
      newVol.unloading_volume_tons,
      newVol.density_tons,
      newVol.density_m3,
    );

    await updateWorkOrderVolume(
      workOrderId,
      {
        completionDate: newVol.completion_date,
        volumeUnit: newVol.volume_unit,
        densityTons: newVol.density_tons.toString(),
        densityM3: newVol.density_m3.toString(),
        loadingVolumeTons: newVol.loading_volume_tons.toString(),
        unloadingVolumeTons: newVol.unloading_volume_tons.toString(),
        loadingVolumeM3: conversions.loadingVolumeM3.toString(),
        unloadingVolumeM3: conversions.unloadingVolumeM3.toString(),
        volumeDifferenceTons: conversions.volumeDifferenceTons.toString(),
        volumeDifferenceM3: conversions.volumeDifferenceM3.toString(),
        updatedAt: now,
      },
      tx,
    );
  }
}
