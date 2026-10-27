#!/usr/bin/env bun
/**
 * Seed SPK for verifying the Reporting pages (FE-S5-04/05/06). Requires the
 * baseline master data from seed-dev (`bun run db:seed`).
 *
 *   bun src/db/seed-reporting-qa.ts            reset + insert, then print the expectation sheet
 *   bun src/db/seed-reporting-qa.ts --clean    remove everything this script created
 *   --allow-remote                             allow a non-local DATABASE_URL host (disposable DB only)
 *
 * Re-running is idempotent in outcome: the previous run is deleted first, so
 * dates are re-anchored on today and the boundary rows stay on day 0 / day 62.
 */
import { SQL } from "bun";
import { drizzle } from "drizzle-orm/bun-sql";
import { DEV_SEED_REQUIRED_TABLES, assertTablesExist } from "../db-preflight";
import * as schema from "../schema";
import { buildAllSpecs } from "./all-specs";
import { jakartaToday } from "./dates";
import { assertSafeTarget } from "./guard";
import { cleanSeed } from "./clean";
import { countForeignDoneRows, insertSeed } from "./persist";
import { printExpectationSheet } from "./print-sheet";
import { REPORT_VIEWS } from "./views";

const REQUIRED_TABLES = [
  ...DEV_SEED_REQUIRED_TABLES,
  "work_orders",
  "work_order_volumes",
  "voucher_redemptions",
];

const flags = new Set(Bun.argv.slice(2));
const databaseUrl = Bun.env.DATABASE_URL;
if (!databaseUrl) {
  console.error("DATABASE_URL is not set.");
  process.exit(1);
}
assertSafeTarget(databaseUrl, flags.has("--allow-remote"));

const client = new SQL(databaseUrl);
try {
  await assertTablesExist(client, REQUIRED_TABLES, "Reporting QA seed");
  const db = drizzle({ client, schema, casing: "snake_case" });
  const today = jakartaToday();

  if (flags.has("--clean")) {
    const removed = await db.transaction((tx) => cleanSeed(tx));
    console.log(
      `Removed ${removed.workOrders} SPK and ${removed.vehicles} QA vehicle(s) (prefix SEED-RPT-).`,
    );
  } else {
    const specs = buildAllSpecs();
    const foreignRows = await db.transaction(async (tx) => {
      await cleanSeed(tx);
      await insertSeed(tx, specs, today);
      return countForeignDoneRows(tx, today);
    });
    printExpectationSheet(specs, REPORT_VIEWS, today);
    if (foreignRows > 0) {
      console.warn(
        `WARNING: ${foreignRows} non-seed SPK with status done fall inside the 62-day window; Totals on screen will differ from the sheet above.`,
      );
    }
  }
} finally {
  await client.close();
}
