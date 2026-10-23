import type { ApiFailure } from "@/lib/api-client";

export function getReportErrorMessage(error: ApiFailure["error"], fallback: string): string {
  switch (error.code) {
    case "FORBIDDEN":
      return "Anda tidak memiliki akses ke laporan ini";
    case "RATE_LIMITED":
      return "Terlalu banyak permintaan ekspor, coba lagi dalam satu menit";
    case "VALIDATION_ERROR":
    case "NETWORK_ERROR":
      return error.message || fallback;
    default:
      return fallback;
  }
}
