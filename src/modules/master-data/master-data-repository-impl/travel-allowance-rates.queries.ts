import { db } from "@/db/client";
import { travelAllowanceRates, locations, categories } from "@/db/schema";
import type { TravelAllowanceRateRow } from "@/db/schema";
import { eq, and, ilike, count, aliasedTable, sql } from "drizzle-orm";
import type { QueryClient, Tx } from "../master-data.repository";
import { buildScopedTokenSearch } from "@/lib/search-columns";
import type { TravelAllowanceSearchColumn } from "../travel-allowance-rates-list/travel-allowance-rates-list.schema";
import { TRAVEL_ALLOWANCE_SEARCH_COLUMNS } from "../travel-allowance-rates-list/travel-allowance-rates-list.schema";

const originLocations = aliasedTable(locations, "origin_locations");
const destinationLocations = aliasedTable(locations, "destination_locations");

export type TravelAllowanceRateWithRelations = TravelAllowanceRateRow & {
  origin_location: { id: string; code: string; name: string };
  destination_location: { id: string; code: string; name: string };
  vehicle_category: string;
};

export async function findTravelAllowanceRateById(
  id: string,
  tx?: QueryClient,
): Promise<TravelAllowanceRateWithRelations | undefined> {
  const client = tx ?? db;
  const [row] = await client
    .select({
      id: travelAllowanceRates.id,
      originLocationId: travelAllowanceRates.originLocationId,
      destinationLocationId: travelAllowanceRates.destinationLocationId,
      vehicleCategoryId: travelAllowanceRates.vehicleCategoryId,
      amount: travelAllowanceRates.amount,
      currency: travelAllowanceRates.currency,
      isActive: travelAllowanceRates.isActive,
      createdAt: travelAllowanceRates.createdAt,
      updatedAt: travelAllowanceRates.updatedAt,
      origin_location: {
        id: originLocations.id,
        code: originLocations.code,
        name: originLocations.name,
      },
      destination_location: {
        id: destinationLocations.id,
        code: destinationLocations.code,
        name: destinationLocations.name,
      },
      vehicle_category: categories.name,
    })
    .from(travelAllowanceRates)
    .innerJoin(originLocations, eq(travelAllowanceRates.originLocationId, originLocations.id))
    .innerJoin(
      destinationLocations,
      eq(travelAllowanceRates.destinationLocationId, destinationLocations.id),
    )
    .innerJoin(categories, eq(travelAllowanceRates.vehicleCategoryId, categories.id))
    .where(eq(travelAllowanceRates.id, id))
    .limit(1);

  return row as TravelAllowanceRateWithRelations | undefined;
}

export async function findTravelAllowanceRatesList(
  params: {
    q: string;
    searchColumns?: TravelAllowanceSearchColumn[] | undefined;
    isActive: boolean;
    limit: number;
    offset: number;
  },
  tx?: QueryClient,
): Promise<{ rows: TravelAllowanceRateWithRelations[]; total: number }> {
  const client = tx ?? db;
  const conditions = [eq(travelAllowanceRates.isActive, params.isActive)];

  const tokenCond = buildScopedTokenSearch(
    params.q,
    {
      origin_location: (t) => ilike(originLocations.name, `%${t}%`),
      destination_location: (t) => ilike(destinationLocations.name, `%${t}%`),
      category: (t) => ilike(categories.name, `%${t}%`),
      // Match the whole-rupiah part against the digits typed ("150.000" and "150000" are
      // equal). A token without digits must match nothing: an empty digit string would turn
      // `ilike '%%'` into a match for every row and defeat the whole search.
      amount: (t) => {
        const digits = t.replace(/\D/g, "");
        return digits
          ? ilike(sql`trunc(${travelAllowanceRates.amount})::bigint::text`, `%${digits}%`)
          : sql`false`;
      },
    },
    TRAVEL_ALLOWANCE_SEARCH_COLUMNS,
    params.searchColumns,
  );
  if (tokenCond) conditions.push(tokenCond);

  const [totalRow] = await client
    .select({ count: count() })
    .from(travelAllowanceRates)
    .innerJoin(originLocations, eq(travelAllowanceRates.originLocationId, originLocations.id))
    .innerJoin(
      destinationLocations,
      eq(travelAllowanceRates.destinationLocationId, destinationLocations.id),
    )
    .innerJoin(categories, eq(travelAllowanceRates.vehicleCategoryId, categories.id))
    .where(and(...conditions));

  const rows = await client
    .select({
      id: travelAllowanceRates.id,
      originLocationId: travelAllowanceRates.originLocationId,
      destinationLocationId: travelAllowanceRates.destinationLocationId,
      vehicleCategoryId: travelAllowanceRates.vehicleCategoryId,
      amount: travelAllowanceRates.amount,
      currency: travelAllowanceRates.currency,
      isActive: travelAllowanceRates.isActive,
      createdAt: travelAllowanceRates.createdAt,
      updatedAt: travelAllowanceRates.updatedAt,
      origin_location: {
        id: originLocations.id,
        code: originLocations.code,
        name: originLocations.name,
      },
      destination_location: {
        id: destinationLocations.id,
        code: destinationLocations.code,
        name: destinationLocations.name,
      },
      vehicle_category: categories.name,
    })
    .from(travelAllowanceRates)
    .innerJoin(originLocations, eq(travelAllowanceRates.originLocationId, originLocations.id))
    .innerJoin(
      destinationLocations,
      eq(travelAllowanceRates.destinationLocationId, destinationLocations.id),
    )
    .innerJoin(categories, eq(travelAllowanceRates.vehicleCategoryId, categories.id))
    .where(and(...conditions))
    .orderBy(originLocations.name, destinationLocations.name)
    .limit(params.limit)
    .offset(params.offset);

  return { rows: rows as TravelAllowanceRateWithRelations[], total: totalRow?.count ?? 0 };
}

export async function findActiveTravelAllowanceRateByTripleKey(
  input: {
    originLocationId: string;
    destinationLocationId: string;
    vehicleCategoryId: string;
  },
  tx?: QueryClient,
): Promise<TravelAllowanceRateRow | undefined> {
  const client = tx ?? db;
  const [row] = await client
    .select()
    .from(travelAllowanceRates)
    .where(
      and(
        eq(travelAllowanceRates.originLocationId, input.originLocationId),
        eq(travelAllowanceRates.destinationLocationId, input.destinationLocationId),
        eq(travelAllowanceRates.vehicleCategoryId, input.vehicleCategoryId),
        eq(travelAllowanceRates.isActive, true),
      ),
    )
    .limit(1);
  return row;
}

export async function insertTravelAllowanceRate(
  input: {
    originLocationId: string;
    destinationLocationId: string;
    vehicleCategoryId: string;
    amount: string;
    currency: string;
  },
  tx: Tx,
): Promise<TravelAllowanceRateRow> {
  const [row] = await tx
    .insert(travelAllowanceRates)
    .values({
      originLocationId: input.originLocationId,
      destinationLocationId: input.destinationLocationId,
      vehicleCategoryId: input.vehicleCategoryId,
      amount: input.amount,
      currency: input.currency,
      isActive: true,
    })
    .returning();

  if (!row) {
    throw new Error("Failed to insert travel allowance rate");
  }
  return row;
}

export async function updateTravelAllowanceRate(
  id: string,
  patch: {
    originLocationId?: string;
    destinationLocationId?: string;
    vehicleCategoryId?: string;
    amount?: string;
    currency?: string;
  },
  tx: Tx,
): Promise<TravelAllowanceRateRow> {
  const [row] = await tx
    .update(travelAllowanceRates)
    .set({
      ...patch,
      updatedAt: new Date(),
    })
    .where(eq(travelAllowanceRates.id, id))
    .returning();

  if (!row) {
    throw new Error("Failed to update travel allowance rate");
  }
  return row;
}

export async function deleteTravelAllowanceRate(
  id: string,
  tx: Tx,
): Promise<TravelAllowanceRateRow> {
  const [row] = await tx
    .update(travelAllowanceRates)
    .set({
      isActive: false,
      updatedAt: new Date(),
    })
    .where(eq(travelAllowanceRates.id, id))
    .returning();

  if (!row) {
    throw new Error("Failed to delete travel allowance rate");
  }
  return row;
}

export async function findActiveTravelAllowanceRatesWithRelations(tx?: QueryClient): Promise<
  Array<{
    id: string | null;
    amount: string;
    origin_name: string | null;
    destination_name: string | null;
    vehicle_category: string;
  }>
> {
  const client = tx ?? db;
  return await client
    .select({
      id: travelAllowanceRates.id,
      amount: travelAllowanceRates.amount,
      origin_name: originLocations.name,
      destination_name: destinationLocations.name,
      vehicle_category: categories.name,
    })
    .from(travelAllowanceRates)
    .innerJoin(originLocations, eq(travelAllowanceRates.originLocationId, originLocations.id))
    .innerJoin(
      destinationLocations,
      eq(travelAllowanceRates.destinationLocationId, destinationLocations.id),
    )
    .innerJoin(categories, eq(travelAllowanceRates.vehicleCategoryId, categories.id))
    .where(eq(travelAllowanceRates.isActive, true))
    .orderBy(originLocations.name, destinationLocations.name);
}
