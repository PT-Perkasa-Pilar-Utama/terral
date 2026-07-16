// Note: Centralizing edit permissions here ensures consistent role-matrix enforcement
// across all edit flows. We define these explicitly per status because the business rules
// dictate different editing boundaries depending on the SPK lifecycle phase.

type WorkOrderStatus = "ongoing" | "ready_to_process" | "done";

/** Work-order field keys that may appear on the edit form. */
export type EditableFieldKey =
  | "order_date"
  | "order_type"
  | "customer_id"
  | "material_id"
  | "origin_location_id"
  | "destination_location_id"
  | "vehicle_type"
  | "vehicle_id"
  | "driver_id"
  | "delivery_note_number"
  | "delivery_order_number"
  | "has_travel_allowance";

// --- ready_to_process ------------------------------------------

const READY_FIELDMAN_2: ReadonlySet<EditableFieldKey> = new Set([
  "order_date",
  "customer_id",
  "material_id",
  "origin_location_id",
  "destination_location_id",
  "vehicle_type",
  "vehicle_id",
]);

const READY_SUPER_ADMIN: ReadonlySet<EditableFieldKey> = new Set([
  "order_date",
  "order_type",
  "customer_id",
  "material_id",
  "origin_location_id",
  "destination_location_id",
  "vehicle_type",
  "vehicle_id",
  "driver_id",
  "delivery_note_number",
  "delivery_order_number",
  "has_travel_allowance",
]);

// --- ongoing ----------------------------------------------------

const ONGOING_FIELDMAN_1: ReadonlySet<EditableFieldKey> = new Set([
  "order_date",
  "customer_id",
  "material_id",
  "origin_location_id",
  "destination_location_id",
  "vehicle_type",
  "vehicle_id",
  "driver_id",
  "delivery_note_number",
  "delivery_order_number",
  "has_travel_allowance",
]);

const ONGOING_SUPER_ADMIN: ReadonlySet<EditableFieldKey> = READY_SUPER_ADMIN;

// --- done — Section I is Super Admin only -----------------------

const DONE_SUPER_ADMIN: ReadonlySet<EditableFieldKey> = new Set(
  Array.from(READY_SUPER_ADMIN).filter((key) => key !== "has_travel_allowance"),
);

const EMPTY_SET: ReadonlySet<EditableFieldKey> = new Set();

/**
 * Note: `work_order_number` is intentionally excluded from all role sets because
 * it serves as the immutable primary business identifier and must never be changed
 * once generated.
 */
export function getEditableFields(
  role: string,
  status: WorkOrderStatus,
): ReadonlySet<EditableFieldKey> {
  if (status === "ready_to_process") {
    if (role === "fieldman_2") return READY_FIELDMAN_2;
    if (role === "super_admin") return READY_SUPER_ADMIN;
    return EMPTY_SET;
  }

  if (status === "ongoing") {
    if (role === "fieldman_1") return ONGOING_FIELDMAN_1;
    if (role === "super_admin") return ONGOING_SUPER_ADMIN;
    return EMPTY_SET;
  }

  if (status === "done") {
    if (role === "super_admin") return DONE_SUPER_ADMIN;
    return EMPTY_SET;
  }

  return EMPTY_SET;
}
