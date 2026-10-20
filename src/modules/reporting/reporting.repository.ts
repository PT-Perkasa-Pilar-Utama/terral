import {
  findPurchaseHaulageRows,
  countAndSumPurchaseHaulage,
} from "./reporting-repository-impl/purchase-haulage.queries";
import {
  findPurchaseMaterialRows,
  countAndSumPurchaseMaterial,
} from "./reporting-repository-impl/purchase-material.queries";
import {
  findSaleMaterialRows,
  countAndSumSaleMaterial,
} from "./reporting-repository-impl/sale-material.queries";
import {
  findSaleHaulageRows,
  countAndSumSaleHaulage,
} from "./reporting-repository-impl/sale-haulage.queries";
import {
  findTravelAllowanceRows,
  countAndSumTravelAllowance,
} from "./reporting-repository-impl/travel-allowance.queries";
import { findReportingFilterOptions } from "./reporting-repository-impl/filter-options.queries";

export * from "./reporting-repository-impl/types";
export * from "./reporting-repository-impl/purchase-haulage.queries";
export * from "./reporting-repository-impl/purchase-material.queries";
export * from "./reporting-repository-impl/sale-material.queries";
export * from "./reporting-repository-impl/sale-haulage.queries";
export * from "./reporting-repository-impl/travel-allowance.queries";
export * from "./reporting-repository-impl/filter-options.queries";

export const reportingRepository = {
  findPurchaseHaulageRows,
  countAndSumPurchaseHaulage,
  findPurchaseMaterialRows,
  countAndSumPurchaseMaterial,
  findSaleMaterialRows,
  countAndSumSaleMaterial,
  findSaleHaulageRows,
  countAndSumSaleHaulage,
  findTravelAllowanceRows,
  countAndSumTravelAllowance,
  findFilterOptions: findReportingFilterOptions,
};
