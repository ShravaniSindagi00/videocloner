import IORedis from "ioredis";

const {
  REDIS_HOST,
  REDIS_PORT,
  REDIS_USERNAME,
  REDIS_PASSWORD,
} = process.env;

const redis = new IORedis({
  host: REDIS_HOST,
  port: Number(REDIS_PORT),
  username: REDIS_USERNAME || undefined,
  password: REDIS_PASSWORD || undefined,
  tls: {},

  maxRetriesPerRequest: null,
  enableReadyCheck: false,
});

export async function enqueueCreatorSync({ creatorId, platform, name, handle }) {
  // ✅ Bull queue name must match: 'creator-sync'
  // ✅ Bull Redis list key pattern:
  //    bull:<queueName>:wait
  // ✅ Job payload goes inside job JSON object

  const queueName = "creator-sync";
  const jobId = `sync:${platform}:${creatorId}`;
  const now = Date.now();

  const job = {
    id: jobId,
    name: "sync_creator",
    data: { creatorId, platform, name, handle },
    opts: {
      jobId,
      removeOnComplete: true,
      attempts: 2,
      backoff: 5000,
      timestamp: now,
    },
    timestamp: now,
  };

  // ✅ Push job into Bull waiting list
  // Bull expects JSON string
  await redis.lpush(`bull:${queueName}:wait`, JSON.stringify(job));

  return jobId;
}
