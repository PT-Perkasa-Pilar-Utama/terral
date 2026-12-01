import { mock } from "bun:test";

// Single process-global stub for `@/lib/redis`, registered once in
// scripts/test-preload.ts. Bun's mock.module() is sticky across test files
// sharing a worker process: a file that re-registers "@/lib/redis" with its
// own partial object wipes out every method other files in the same worker
// rely on, with failures depending on file load order (same disease the
// @/lib/config preload above already fixes for config). Every test
// configures behavior on these shared spies instead of re-mocking the module.

const defaultImpl = {
  get: (_key: string): Promise<string | null> => Promise.resolve(null),
  set: (_key: string, _value: string, ..._options: unknown[]): Promise<string> =>
    Promise.resolve("OK"),
  setnx: (_key: string, _value: string): Promise<number> => Promise.resolve(1),
  del: (_key: string): Promise<number> => Promise.resolve(1),
  smembers: (_key: string): Promise<string[]> => Promise.resolve([]),
  srem: (_key: string, ..._members: string[]): Promise<number> => Promise.resolve(1),
  send: (_command: string, _args: string[]): Promise<unknown> => Promise.resolve(null),
  incr: (_key: string): Promise<number> => Promise.resolve(1),
  decr: (_key: string): Promise<number> => Promise.resolve(0),
  expire: (_key: string, _seconds: number): Promise<number> => Promise.resolve(1),
  ttl: (_key: string): Promise<number> => Promise.resolve(-1),
};

export const redisMock = {
  get: mock(defaultImpl.get),
  set: mock(defaultImpl.set),
  setnx: mock(defaultImpl.setnx),
  del: mock(defaultImpl.del),
  smembers: mock(defaultImpl.smembers),
  srem: mock(defaultImpl.srem),
  send: mock(defaultImpl.send),
  incr: mock(defaultImpl.incr),
  decr: mock(defaultImpl.decr),
  expire: mock(defaultImpl.expire),
  ttl: mock(defaultImpl.ttl),
};

type RedisMockKey = keyof typeof defaultImpl;

// Drops any per-test mockImplementation/mockReturnValue override and call
// history, restoring the shared defaults. Call in beforeEach.
export function resetRedisMock(): void {
  for (const key of Object.keys(defaultImpl) as RedisMockKey[]) {
    redisMock[key].mockReset();
    redisMock[key].mockImplementation(defaultImpl[key] as never);
  }
}
