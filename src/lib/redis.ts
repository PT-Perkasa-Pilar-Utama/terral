import { Redis } from "ioredis";
import { config } from "./config";

// Single shared Redis client for the application process.
// We use lazyConnect: true to avoid crashing at module-load time if
// REDIS_URL is not immediately reachable.
export const redis = new Redis(config.REDIS_URL, {
  lazyConnect: true,
  maxRetriesPerRequest: 1,
});

// Avoid "unhandled error" crashes if Redis goes down at runtime.
redis.on("error", (err) => {
  console.error("Redis Error:", err);
});
