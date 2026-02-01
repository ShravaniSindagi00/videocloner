import IORedis from "ioredis";

const {
  REDIS_HOST,
  REDIS_PORT,
  REDIS_USERNAME,
  REDIS_PASSWORD,
} = process.env;

if (!REDIS_HOST || !REDIS_PORT) {
  throw new Error("Missing REDIS_HOST or REDIS_PORT");
}

const redis = new IORedis({
  host: REDIS_HOST,
  port: Number(REDIS_PORT),
  username: REDIS_USERNAME || undefined,
  password: REDIS_PASSWORD || undefined,
  tls: {},

  maxRetriesPerRequest: null,
  enableReadyCheck: false,
});

const QUEUE_KEY = "queue:creator-sync";

export async function enqueueCreatorSync({ creatorId, platform, name, handle }) {
  if (!creatorId || !platform) {
    throw new Error("creatorId and platform required");
  }

  const jobId = `sync:${platform}:${creatorId}:${Date.now()}`;

  const job = {
    jobId,
    type: "sync_creator",
    data: { creatorId, platform, name, handle },
    timestamp: Date.now(),
  };

  await redis.lpush(QUEUE_KEY, JSON.stringify(job));

  return jobId;
}
