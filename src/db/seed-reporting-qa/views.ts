import { purchaseHaulageViews, purchaseMaterialViews } from "./views-purchase";
import { saleHaulageViews, saleMaterialViews, travelAllowanceViews } from "./views-sale";
import type { ReportView } from "./types";

export const REPORT_VIEWS: ReportView[] = [
  ...purchaseHaulageViews,
  ...purchaseMaterialViews,
  ...saleMaterialViews,
  ...saleHaulageViews,
  ...travelAllowanceViews,
];
