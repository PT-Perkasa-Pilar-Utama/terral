import { z } from "zod";

// "Lokasi Asal" autocomplete accepts origin + bidirectional; "Lokasi Tujuan"
// accepts destination + bidirectional (AC-02.04).
export const locationTypeSchema = z.enum(["origin", "destination", "bidirectional"]);
export type LocationType = z.infer<typeof locationTypeSchema>;
