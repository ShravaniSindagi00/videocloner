import { registerCreatorSyncWorker } from "./workers/creatorSync.worker.js";

process.on("unhandledRejection", (reason) => {
  console.error("[worker] UNHANDLED REJECTION:", reason);
});

process.on("uncaughtException", (err) => {
  console.error("[worker] UNCAUGHT EXCEPTION:", err);
});

console.log("[worker] started");

registerCreatorSyncWorker();
