import Redis from "ioredis";

const globalForRedis = globalThis as unknown as {
  redisClient: Redis | undefined;
};

export function getRedisClient(): Redis | null {
  const url = process.env.REDIS_URL;
  if (!url) return null;

  if (!globalForRedis.redisClient) {
    globalForRedis.redisClient = new Redis(url, {
      maxRetriesPerRequest: 1,
      enableOfflineQueue: false,
      lazyConnect: true,
    });

    globalForRedis.redisClient.on("error", (err) => {
      if (process.env.NODE_ENV !== "test") {
        console.warn("[Redis] Connection warning:", err.message);
      }
    });
  }

  return globalForRedis.redisClient;
}
