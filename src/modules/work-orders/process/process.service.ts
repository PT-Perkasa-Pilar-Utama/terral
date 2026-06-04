import { MOCK_RESPONSE } from "./process.schema";
import type { ProcessWorkOrderResponse } from "./process.schema";
import { calculateVolumeConversion } from "./volume-conversion";

// Sprint-0 scaffold. Real implementation lands per docs/TASK_BREAKDOWN.md.
export function processService(): ProcessWorkOrderResponse {
  // Reference the function directly or just execute a dummy call to keep import active
  const _ = calculateVolumeConversion;
  return MOCK_RESPONSE;
}
