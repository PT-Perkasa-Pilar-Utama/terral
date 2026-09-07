import { redis } from "./redis";

export async function invalidateUserSessions(
  userId: string,
  reason: string = "1",
): Promise<number> {
  const jtisKey = `auth:user:${userId}:jtis`;
  const jtis = await redis.smembers(jtisKey);
  const ttl = 7 * 24 * 3600; // 7 days fallback TTL

  if (jtis.length > 0) {
    for (const jti of jtis) {
      await redis.set(`auth:blacklist:${jti}`, reason, "EX", ttl);
    }
    await redis.del(jtisKey);
  }
  return jtis.length;
}
