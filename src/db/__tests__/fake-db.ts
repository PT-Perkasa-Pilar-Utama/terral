// Test double for `@/db/client`. Reads resolve to canned rows, and every audit
// insert is recorded so a test can assert on what a service wrote.
//
// All test files share one state object: `mock.module` keeps whichever
// `@/db/client` mock loaded first, so each file must read and write this state.

export type FakeDbState = {
  entityRows: Array<{ id: string; name: string }>;
  reportRows: Array<Record<string, unknown>>;
  auditValues: Array<Record<string, unknown>>;
  transactions: number;
};

export const fakeDbState: FakeDbState = {
  entityRows: [],
  reportRows: [],
  auditValues: [],
  transactions: 0,
};

type FakeQuery = Promise<unknown> & {
  from: () => FakeQuery;
  innerJoin: () => FakeQuery;
  leftJoin: () => FakeQuery;
  where: () => FakeQuery;
  orderBy: () => FakeQuery;
  limit: () => FakeQuery;
  offset: () => FakeQuery;
};

// Every chain method returns the same query, and awaiting it yields `rows`.
function fakeQuery(rows: unknown[]): FakeQuery {
  const query: FakeQuery = Object.assign(Promise.resolve(rows), {
    from: () => query,
    innerJoin: () => query,
    leftJoin: () => query,
    where: () => query,
    orderBy: () => query,
    limit: () => query,
    offset: () => query,
  });
  return query;
}

// Entity-name lookups select exactly `id` and `name`; every other query selects more.
function isEntityLookup(fields: unknown): boolean {
  if (typeof fields !== "object" || fields === null) return false;
  const keys = Object.keys(fields).sort();
  return keys.length === 2 && keys[0] === "id" && keys[1] === "name";
}

type FakeTx = {
  select: (fields?: unknown) => FakeQuery;
  insert: () => { values: (row: Record<string, unknown>) => Promise<void> };
};

export type FakeDb = FakeTx & {
  transaction: <T>(callback: (client: FakeTx) => Promise<T>) => Promise<T>;
};

export function createFakeDb(state: FakeDbState): FakeDb {
  const tx: FakeTx = {
    select: (fields) => fakeQuery(isEntityLookup(fields) ? state.entityRows : state.reportRows),
    insert: () => ({
      values: async (row) => {
        state.auditValues.push(row);
      },
    }),
  };
  return {
    ...tx,
    transaction: async <T>(callback: (client: FakeTx) => Promise<T>): Promise<T> => {
      state.transactions += 1;
      return await callback(tx);
    },
  };
}
