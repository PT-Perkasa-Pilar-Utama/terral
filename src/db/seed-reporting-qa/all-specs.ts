import { createSeq } from "./builders";
import { buildHaulageSpecs } from "./scenarios-haulage";
import { buildMaterialSpecs } from "./scenarios-material";
import type { WorkOrderSpec } from "./types";

// One counter across both groups keeps seq (and therefore ids, SPK and
// delivery-note numbers) unique and stable between runs.
export function buildAllSpecs(): WorkOrderSpec[] {
  const next = createSeq();
  return [...buildHaulageSpecs(next), ...buildMaterialSpecs(next)];
}
