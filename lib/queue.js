import Queue from 'bull';

const {
  REDIS_HOST,
  REDIS_PORT,
  REDIS_USERNAME,
  REDIS_PASSWORD,
} = process.env;

if (!REDIS_HOST || !REDIS_PORT) {
  console.warn('[queue] Missing REDIS_HOST or REDIS_PORT');
}

const redisConfig = {
  host: REDIS_HOST,
  port: Number(REDIS_PORT),
  username: REDIS_USERNAME || undefined,
  password: REDIS_PASSWORD || undefined,

  // ✅ hosted redis usually requires TLS
  tls: {},

  // ✅ FIX: stop ioredis from throwing MaxRetriesPerRequestError
  maxRetriesPerRequest: null,

  // ✅ FIX: managed redis sometimes fails ready check
  enableReadyCheck: false,

  // ✅ keep connection alive
  keepAlive: 10000,

  // ✅ retry strategy (prevents hammering)
  retryStrategy(times) {
    const delay = Math.min(times * 200, 2000);
    return delay;
  },
};

console.log('[queue] redis config', {
  host: redisConfig.host,
  port: redisConfig.port,
  hasUsername: !!redisConfig.username,
  hasPassword: !!redisConfig.password,
  tls: true,
});

export const creatorSyncQueue = new Queue('creator-sync', {
  redis: redisConfig,
  defaultJobOptions: {
    attempts: 3,
    backoff: { type: 'exponential', delay: 3000 },
    removeOnComplete: true,
    removeOnFail: false,
  },
});
