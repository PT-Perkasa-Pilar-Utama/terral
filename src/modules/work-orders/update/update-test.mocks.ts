// Side-effect: registers mock.module("@/db/client", ...)
import "./update-test-mocks/db.mock";

// State, types, service mocks, and reset helper
export {
  mockState,
  mockAuditLog,
  mockSignQrToken,
  resetMockState,
  mockRedisDel,
} from "./update-test-mocks/types";
export type { MockWorkOrderDetail, UpdateMockState } from "./update-test-mocks/types";
