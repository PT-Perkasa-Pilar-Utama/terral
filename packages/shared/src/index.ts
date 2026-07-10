// @terral/shared — cross-cutting literal unions and constants.
//
// What lives here:
//   - Zod enum schemas + their inferred TypeScript types
//   - Small constants and label maps that both server and client need
//
// What does NOT live here:
//   - Per-endpoint request/response shapes (those live in
//     src/modules/<service>/<endpoint>/<endpoint>.schema.ts)
//   - Drizzle table inferences (those live in src/db/schema.ts)
//   - React components, hooks, or any browser-only code

export * from "./role";
export * from "./work-order-status";
export * from "./order-type";
export * from "./vehicle-type";
export * from "./voucher";
export * from "./attachment-category";
export * from "./location-type";
export * from "./constants";
export * from "./category";
