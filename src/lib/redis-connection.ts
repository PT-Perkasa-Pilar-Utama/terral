import { withTimeout } from "./timeout";

// How long a Redis command waits for a connection before failing. A healthy
// connect takes milliseconds; this only bounds the wait during an outage.
export const REDIS_CONNECT_WAIT_MS = 2_000;

const REDIS_UNAVAILABLE_MESSAGE = "Redis connection unavailable";

export type ConnectableClient = {
  readonly connected: boolean;
  connect: () => Promise<void>;
};

type ConnectAttempt = {
  promise: Promise<void>;
  startedAt: number;
};

// One in-flight connect attempt per client, shared by concurrent callers.
const pendingConnects = new WeakMap<ConnectableClient, ConnectAttempt>();

async function connectOnce(client: ConnectableClient): Promise<void> {
  try {
    await client.connect();
  } finally {
    pendingConnects.delete(client);
  }
}

// Resolves once the client is connected. Throws when the attempt fails or the
// wait runs out. Only the first caller of an attempt waits up to `waitMs`: once
// an attempt has outlived that, Redis is treated as down and later callers fail
// at once until the attempt ends. The attempt keeps running in the background,
// so commands recover as soon as it connects.
export async function ensureConnected(
  client: ConnectableClient,
  waitMs: number = REDIS_CONNECT_WAIT_MS,
): Promise<void> {
  if (client.connected) return;
  let attempt = pendingConnects.get(client);
  if (attempt === undefined) {
    attempt = { promise: connectOnce(client), startedAt: performance.now() };
    pendingConnects.set(client, attempt);
  }
  const remainingMs = waitMs - (performance.now() - attempt.startedAt);
  if (remainingMs <= 0) throw new Error(REDIS_UNAVAILABLE_MESSAGE);
  await withTimeout(attempt.promise, remainingMs, REDIS_UNAVAILABLE_MESSAGE);
}
