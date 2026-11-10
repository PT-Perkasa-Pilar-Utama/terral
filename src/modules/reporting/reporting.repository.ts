import {
  findPurchaseHaulageRows,
  findAllPurchaseHaulageRows,
  countAndSumPurchaseHaulage,
} from "./reporting-repository-impl/purchase-haulage.queries";
import {
  findPurchaseMaterialRows,
  findAllPurchaseMaterialRows,
  countAndSumPurchaseMaterial,
} from "./reporting-repository-impl/purchase-material.queries";
import {
  findSaleMaterialRows,
  findAllSaleMaterialRows,
  countAndSumSaleMaterial,
} from "./reporting-repository-impl/sale-material.queries";
import {
  findSaleHaulageRows,
  findAllSaleHaulageRows,
  countAndSumSaleHaulage,
} from "./reporting-repository-impl/sale-haulage.queries";
import {
  findTravelAllowanceRows,
  findAllTravelAllowanceRows,
  countAndSumTravelAllowance,
} from "./reporting-repository-impl/travel-allowance.queries";
import { findReportingFilterOptions } from "./reporting-repository-impl/filter-options.queries";
import { findEntityNamesByIds } from "./reporting-repository-impl/entity-names.queries";

export * from "./reporting-repository-impl/types";
export * from "./reporting-repository-impl/purchase-haulage.queries";
export * from "./reporting-repository-impl/purchase-material.queries";
export * from "./reporting-repository-impl/sale-material.queries";
export * from "./reporting-repository-impl/sale-haulage.queries";
export * from "./reporting-repository-impl/travel-allowance.queries";
export * from "./reporting-repository-impl/filter-options.queries";
export * from "./reporting-repository-impl/entity-names.queries";

export const reportingRepository = {
  findPurchaseHaulageRows,
  findAllPurchaseHaulageRows,
  countAndSumPurchaseHaulage,
  findPurchaseMaterialRows,
  findAllPurchaseMaterialRows,
  countAndSumPurchaseMaterial,
  findSaleMaterialRows,
  findAllSaleMaterialRows,
  countAndSumSaleMaterial,
  findSaleHaulageRows,
  findAllSaleHaulageRows,
  countAndSumSaleHaulage,
  findTravelAllowanceRows,
  findAllTravelAllowanceRows,
  countAndSumTravelAllowance,
  findFilterOptions: findReportingFilterOptions,
  findEntityNamesByIds,
};
