import type { VolumeMilli, WorkOrderSpec } from "./types";

export type SeqSource = () => number;

export function createSeq(): SeqSource {
  let current = 0;
  return () => {
    current += 1;
    return current;
  };
}

// M3 follows the ton figure at a fixed 1.6 t/m3 so the two QTY groups stay
// consistent without hand-typing every pair.
const TON_PER_M3 = 1.6;

// difference = loading - unloading, matching the "SELISIH LOAD-UNLOAD" label:
// positive means the load shrank in transit, negative means it grew.
export function volume(loadingTonMilli: number, differenceTonMilli: number): VolumeMilli {
  const unloadingTon = loadingTonMilli - differenceTonMilli;
  return {
    loadingTon: loadingTonMilli,
    unloadingTon,
    loadingM3: Math.round(loadingTonMilli / TON_PER_M3),
    unloadingM3: Math.round(unloadingTon / TON_PER_M3),
  };
}

export function differenceTon(v: VolumeMilli): number {
  return v.loadingTon - v.unloadingTon;
}

export function differenceM3(v: VolumeMilli): number {
  return v.loadingM3 - v.unloadingM3;
}

type SpecBase = Omit<WorkOrderSpec, "seq" | "status" | "travelAllowance" | "withDeliveryOrder"> &
  Partial<Pick<WorkOrderSpec, "status" | "travelAllowance" | "withDeliveryOrder">>;

export function spec(next: SeqSource, base: SpecBase): WorkOrderSpec {
  const status = base.status ?? "done";
  return {
    ...base,
    seq: next(),
    status,
    travelAllowance: base.travelAllowance ?? 0,
    withDeliveryOrder: base.withDeliveryOrder ?? false,
    volume: status === "done" ? base.volume : null,
  };
}

export function repeat<T>(count: number, build: (index: number) => T): T[] {
  return Array.from({ length: count }, (_, index) => build(index));
}
