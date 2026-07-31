// Pure helper functions and types for the edit-spk presenter.
// Extracted to keep the presenter under 300 lines.

import type { WorkOrderDetail, WorkOrderPatch } from "@/modules/work-orders/work-orders.schema";

import type { CreateWorkOrderRequest } from "@/modules/work-orders/create/create.schema";

/**
 * EditFormValues requires all fields to be present.
 * Note: We cannot use the generated WorkOrderPatch directly for form state because react-hook-form
 * needs complete initial values to determine "dirty" state correctly against the server's data.
 */
export type EditFormValues = CreateWorkOrderRequest & {
  additional_travel_allowance_amount?: number;
};

/**
 * Note: We map the complex nested WorkOrderDetail response into a flat structure
 * that matches exactly what the form inputs expect.
 */
export function buildFormDefaults(wo: WorkOrderDetail): EditFormValues {
  return {
    order_date: wo.order_date,
    order_type: wo.order_type,
    customer_id: wo.customer.id,
    material_id: wo.material?.id ?? null,
    origin_location_id: wo.origin_location.id,
    destination_location_id: wo.destination_location.id,
    vehicle_type: wo.vehicle_type,
    vehicle_id: wo.vehicle.id,
    driver_id: wo.driver.id,
    delivery_note_number: wo.delivery_note_number,
    delivery_order_number: wo.delivery_order_number,
    has_travel_allowance: wo.has_travel_allowance,
    additional_travel_allowance_amount: wo.additional_travel_allowance_amount,
  };
}

/**
 * Note: Since AutocompleteFields need labels for initial display (to avoid immediate network lookups),
 * we derive these labels from the embedded references in the detail response.
 */
export function buildLabelsFromDetail(wo: WorkOrderDetail): Record<string, string> {
  const labels: Record<string, string> = {};
  labels.customer_id = wo.customer.name;
  if (wo.material) labels.material_id = wo.material.name;
  labels.origin_location_id = wo.origin_location.name;
  labels.destination_location_id = wo.destination_location.name;
  labels.vehicle_id = wo.vehicle.plate_number;
  labels.driver_id = wo.driver.name;
  return labels;
}

/**
 * Note: To prevent unintentional overwrites and reduce payload size, we compare current values
 * against original values and produce a WorkOrderPatch that contains ONLY the fields that actually changed.
 */
export function computePatch(
  original: EditFormValues,
  current: EditFormValues,
  editableFields: ReadonlySet<string>,
): WorkOrderPatch {
  const patch: WorkOrderPatch = {};
  if (editableFields.has("order_date") && current.order_date !== original.order_date) {
    patch.order_date = current.order_date;
  }
  if (editableFields.has("order_type") && current.order_type !== original.order_type) {
    patch.order_type = current.order_type;
  }
  if (editableFields.has("customer_id") && current.customer_id !== original.customer_id) {
    patch.customer_id = current.customer_id;
  }
  if (editableFields.has("material_id") && current.material_id !== original.material_id) {
    patch.material_id = current.material_id;
  }
  if (
    editableFields.has("origin_location_id") &&
    current.origin_location_id !== original.origin_location_id
  ) {
    patch.origin_location_id = current.origin_location_id;
  }
  if (
    editableFields.has("destination_location_id") &&
    current.destination_location_id !== original.destination_location_id
  ) {
    patch.destination_location_id = current.destination_location_id;
  }
  if (editableFields.has("vehicle_type") && current.vehicle_type !== original.vehicle_type) {
    patch.vehicle_type = current.vehicle_type;
  }
  if (editableFields.has("vehicle_id") && current.vehicle_id !== original.vehicle_id) {
    patch.vehicle_id = current.vehicle_id;
  }
  if (editableFields.has("driver_id") && current.driver_id !== original.driver_id) {
    patch.driver_id = current.driver_id;
  }
  if (
    editableFields.has("delivery_note_number") &&
    current.delivery_note_number !== original.delivery_note_number
  ) {
    patch.delivery_note_number = current.delivery_note_number;
  }
  if (
    editableFields.has("delivery_order_number") &&
    current.delivery_order_number !== original.delivery_order_number
  ) {
    patch.delivery_order_number = current.delivery_order_number;
  }
  if (
    editableFields.has("has_travel_allowance") &&
    current.has_travel_allowance !== original.has_travel_allowance
  ) {
    patch.has_travel_allowance = current.has_travel_allowance;
  }
  if (
    current.additional_travel_allowance_amount !== undefined &&
    current.additional_travel_allowance_amount !== original.additional_travel_allowance_amount
  ) {
    patch.additional_travel_allowance_amount = current.additional_travel_allowance_amount;
  }
  return patch;
}
