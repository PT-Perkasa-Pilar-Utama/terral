import {
  findPurchaseHaulageRows,
  countAndSumPurchaseHaulage,
} from "./reporting-repository-impl/purchase-haulage.queries";
import {
  findPurchaseMaterialRows,
  countAndSumPurchaseMaterial,
} from "./reporting-repository-impl/purchase-material.queries";

export * from "./reporting-repository-impl/types";
export * from "./reporting-repository-impl/purchase-haulage.queries";
export * from "./reporting-repository-impl/purchase-material.queries";

export const reportingRepository = {
  findPurchaseHaulageRows,
  countAndSumPurchaseHaulage,
  findPurchaseMaterialRows,
  countAndSumPurchaseMaterial,
};
