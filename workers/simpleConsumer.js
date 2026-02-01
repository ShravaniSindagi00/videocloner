import IORedis from "ioredis";
import { syncCreatorJob } from "./syncCreator.job.js";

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

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

export async function startCreatorSyncConsumer() {
  console.log("[worker] ioredis consumer online");
  console.log("[worker] waiting for jobs on:", QUEUE_KEY);

  while (true) {
    try {
      const res = await redis.brpop(QUEUE_KEY, 0); // blocks forever
      if (!res) continue;

      const [, raw] = res;

      let job;
      try {
        job = JSON.parse(raw);
      } catch (err) {
        console.error("[worker] invalid job JSON:", raw);
        continue;
      }

      if (!job?.type || job.type !== "sync_creator") {
        console.warn("[worker] unknown job type:", job?.type);
        continue;
      }

      console.log("[worker] JOB RECEIVED", job.jobId, job.data);

      await syncCreatorJob(job.data);

      console.log("[worker] JOB DONE", job.jobId);
    } catch (err) {
      console.error("[worker] consumer loop error:", err);
      await sleep(2000);
    }
  }
}
