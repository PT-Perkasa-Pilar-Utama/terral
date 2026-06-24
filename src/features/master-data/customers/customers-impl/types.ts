import type { Customer } from "@/modules/master-data/master-data.schema";

export type CustomerRow = Customer & {
  inisial?: string;
  category?: string;
};
