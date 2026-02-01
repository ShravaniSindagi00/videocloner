import Queue from "bull";

const {
  REDIS_HOST,
  REDIS_PORT,
  REDIS_USERNAME,
  REDIS_PASSWORD,
} = process.env;

function requireRedisEnv() {
  if (!REDIS_HOST) throw new Error("Missing REDIS_HOST");
  if (!REDIS_PORT) throw new Error("Missing REDIS_PORT");
}

requireRedisEnv();

const redisConfig = {
  host: REDIS_HOST,
  port: Number(REDIS_PORT),
  username: REDIS_USERNAME || undefined,
  password: REDIS_PASSWORD || undefined,
  tls: {},
  maxRetriesPerRequest: null,
  enableReadyCheck: false,
};

export const creatorSyncQueue = new Queue("creator-sync", {
  redis: redisConfig,
  defaultJobOptions: {
    attempts: 3,
    backoff: { type: "exponential", delay: 3000 },
    removeOnComplete: true,
    removeOnFail: false,
  },
});

export async function enqueueCreatorSync({ creatorId, platform, name, handle }) {
  if (!creatorId) throw new Error("creatorId required");
  if (!platform) throw new Error("platform required");

  const jobId = `sync:${platform}:${creatorId}`;

  await creatorSyncQueue.add(
    "sync_creator",
    { creatorId, platform, name, handle },
    {
      jobId,
      removeOnComplete: true,
      attempts: 2,
      backoff: { type: "fixed", delay: 5000 },
    }
  );

  return jobId;
}
