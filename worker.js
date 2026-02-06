import { startCreatorSyncConsumer } from "./workers/simpleConsumer.js";
import { interceptConsole } from "./lib/logger.js";

// Initialize global logging for the worker process
interceptConsole("worker");

process.on("unhandledRejection", (reason) => {
  console.error("[worker] UNHANDLED REJECTION:", reason);
});

process.on("uncaughtException", (err) => {
  console.error("[worker] UNCAUGHT EXCEPTION:", err);
});

console.log("[worker] booting...");

await startCreatorSyncConsumer();
