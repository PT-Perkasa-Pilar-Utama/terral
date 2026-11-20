import type { DefaultValues } from "react-hook-form";
import { readDraft } from "@/lib/local-draft";
import { todayJakarta } from "@/lib/utils";
import type { CreateWorkOrderRequest } from "@/modules/work-orders/create/create.schema";

/** Fresh form values. Always recomputed so the date is never stale. */
export function buildDefaults(): DefaultValues<CreateWorkOrderRequest> {
  return { order_date: todayJakarta(), has_travel_allowance: false };
}

/**
 * The saved draft if there is one, otherwise fresh defaults. The backend only
 * accepts today (WIB) as the order date, so a draft's own date is never reused.
 */
export function initialValues(draftKey: string): DefaultValues<CreateWorkOrderRequest> {
  const draft = readDraft<CreateWorkOrderRequest>(draftKey);
  return draft ? { ...draft, order_date: todayJakarta() } : buildDefaults();
}
