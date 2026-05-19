import { RedisClient } from "bun";
import { config } from "./config";

// Single shared Redis client for the application process.
// Bun's native Redis client automatically handles connection
// and reconnection in the background.
const createRedis = (): RedisClient => new RedisClient(config.REDIS_URL);

type Redis = ReturnType<typeof createRedis>;

let redisClient: Redis | null = null;

const getRedis = (): Redis => {
  redisClient ??= createRedis();
  return redisClient;
};

export const redis = new Proxy({} as Redis, {
  get(_target, prop, receiver) {
    return Reflect.get(getRedis(), prop, receiver);
  },
}) as Redis;
