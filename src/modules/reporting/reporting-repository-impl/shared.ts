import { asc } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { locations, workOrders } from "@/db/schema";

// Origin and destination both point at `locations`; aliases keep the two joins apart.
export const originLocation = alias(locations, "origin_location");
export const destinationLocation = alias(locations, "destination_location");

// Every report lists rows by date, then by creation order within the day. The
// page, the totals and the export all share this order (api-specs/08-reporting.md §8.1).
export const REPORT_ROW_ORDER = [asc(workOrders.orderDate), asc(workOrders.workOrderNumber)];
