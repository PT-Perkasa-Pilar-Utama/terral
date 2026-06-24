import type { Material } from "@/modules/master-data/master-data.schema";

export type MaterialRow = Material & {
  category?: string;
  default_unit?: string;
};
