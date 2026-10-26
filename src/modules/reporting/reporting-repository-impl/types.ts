import type { db } from "@/db/client";

export type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];
export type QueryClient = typeof db | Tx;
