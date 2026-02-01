import { registerCreatorSyncWorker } from "./creatorSync.worker.js";

// ✅ we reuse your existing logic but call handler directly
// easiest method: expose a function
export async function syncCreatorHandler(data) {
  // here you should call your actual sync code directly
  // if your worker is written ONLY for bull jobs, we’ll refactor a tiny bit

  const { creatorId, platform, name, handle } = data;

  // You should move your internal job handler logic into a new function, eg:
  // await syncCreator({ creatorId, platform, name, handle })

  // For now, I’ll do the clean approach:
  throw new Error(
    "syncCreatorHandler() not wired yet. You must extract the Bull job logic into a reusable function."
  );
}
