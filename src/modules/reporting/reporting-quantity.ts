// The stored volume difference is unloading - loading (AC-08.05). The report column is
// headed "SELISIH LOAD - UNLOAD", so every reporting surface (table and export) shows
// loading - unloading. `0 - n` keeps a zero difference as +0 instead of -0.
export function loadMinusUnload(storedDifference: number): number {
  return 0 - storedDifference;
}
