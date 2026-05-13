import { z } from "zod";

export const orderTypeSchema = z.enum(["trucking_material", "trucking_only"]);
export type OrderType = z.infer<typeof orderTypeSchema>;

// Display labels (UI is Bahasa Indonesia).
export const ORDER_TYPE_LABELS: Record<OrderType, string> = {
  trucking_material: "Trucking & Material",
  trucking_only: "Trucking Only",
};

// Prefix code used in display_number per AC-09.09 (e.g. "TM.INT.260110-0017").
export const ORDER_TYPE_PREFIX: Record<OrderType, "TM" | "TO"> = {
  trucking_material: "TM",
  trucking_only: "TO",
};
