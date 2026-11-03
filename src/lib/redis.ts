import { RedisClient } from "bun";
import { config } from "./config";
import { ensureConnected, REDIS_CONNECT_WAIT_MS } from "./redis-connection";

// Single shared Redis client for the application process.
//
// Bun's defaults queue every command while the connection is down and only
// fail it once 10 reconnect attempts with backoff are exhausted (about 30 s).
// Every API request goes through the rate limiter, so that stalled the whole
// API during a Redis outage. Instead, the offline queue is off and each command
// first waits for a connection, bounded by REDIS_CONNECT_WAIT_MS (see
// redis-connection.ts). During an outage commands fail fast and callers fall
// back (the limiter fails open); once Redis is back, the next command reconnects.

// Client methods that manage the connection itself and must not wait for one.
const CONNECTION_METHODS: ReadonlySet<PropertyKey> = new Set(["connect", "close"]);

const createRedis = (): RedisClient =>
  new RedisClient(config.REDIS_URL, {
    enableOfflineQueue: false,
    connectionTimeout: REDIS_CONNECT_WAIT_MS,
  });

type Redis = ReturnType<typeof createRedis>;

let redisClient: Redis | null = null;

const getRedis = (): Redis => {
  redisClient ??= createRedis();
  return redisClient;
};

export const redis = new Proxy({} as Redis, {
  get(_target, prop) {
    const instance = getRedis();
    const value = Reflect.get(instance, prop, instance);
    if (typeof value !== "function") return value;
    if (CONNECTION_METHODS.has(prop)) return value.bind(instance);
    return async (...args: unknown[]): Promise<unknown> => {
      await ensureConnected(instance);
      return Reflect.apply(value, instance, args);
    };
  },
}) as Redis;
