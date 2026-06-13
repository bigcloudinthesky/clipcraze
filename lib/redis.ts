import IORedis from "ioredis";

let redis: IORedis | null = null;

export const redisConnectionOptions = {
  url: process.env.REDIS_URL || "redis://localhost:6379",
  maxRetriesPerRequest: null,
  enableReadyCheck: false,
  retryStrategy: (times: number) => Math.min(times * 50, 2000),
};

export function getRedis(): IORedis {
  if (!redis) {
    redis = new IORedis(redisConnectionOptions);

    redis.on("error", (err) => {
      console.error("[Redis] Connection error:", err);
    });

    redis.on("connect", () => {
      console.log("[Redis] Connected");
    });
  }

  return redis;
}

export function getRedisConnection() {
  return redisConnectionOptions;
}

export async function closeRedis(): Promise<void> {
  if (redis) {
    await redis.quit();
    redis = null;
  }
}
