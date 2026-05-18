import { RedisClient } from "bun";
import { config } from "./config";

// Single shared Redis client for the application process.
// Bun's native Redis client automatically handles connection
// and reconnection in the background.
export const redis = new RedisClient(config.REDIS_URL);
