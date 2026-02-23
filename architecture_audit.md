# Deep Audit: Channel Sync & Analytics Architecture

## 1. The Current Lifecycle

When a user adds a channel, the system performs the following sequence:

1. **Next.js API (`POST /api/creators`)**: 
   - Validates the request and upserts a lightweight record into Supabase (`creators` and `user_creators` mapping tables).
   - Marks the channel as `queued` and fires a REST POST to `FastAPI (/api/creator-sync/start)`.
   - **Status**: Excellent. Next.js does not block the user's UI. It hands off the heavy lifting correctly.

2. **FastAPI (`/api/creator-sync/start`)**:
   - Generates a tracking job in the DB.
   - Pushes the task to Redis via Celery: `sync_creator.delay()`.
   - Puts the task onto the default `celery` queue.
   - **Status**: Standard message brokering, functions exactly as designed.

3. **Celery Worker (`workers/creator_sync.py`)**:
   - The worker picks up the job and begins executing.
   - Fetches the creator's channel metrics.
   - Enters a massive `while True` loop to paginate through the platform's API (up to `max_pages=200`).
   - For *each page*, it sequentially:
     - Fetches video IDs.
     - Fetches metrics for those IDs.
     - Upserts into `video_metrics`.
     - Uploads thumbnails to Cloudflare R2 (blocking until the batch finishes).
     - Upserts into `video_content`.
   - After (potentially) thousands of videos and 45 minutes of network I/O, it moves to step 10.
   - Queries the last 2500 videos from Supabase, calculates median views/engagement, flags outliers ("viral", "boosted"), and runs a final massive `upsert`.
   - Finally marks the channel as `idle`.

---

## 2. The Scalability Bottleneck

The fundamental flaw in this architecture is the **monolithic, synchronously-blocking Celery Worker.**

- **Concurrency Limits:** Celery workers run with a fixed pool of OS processes (e.g., `--concurrency=2`). This means one worker container can handle exactly 2 channels at the same time.
- **The 45-Minute Lock:** Because the pagination loop (pages 1 to 200) happens inside a *single* task execution, a massive creator will lock that concurrency slot for 45 minutes.
- **The Traffic Jam:** If 10 users add huge channels simultaneously, all available Celery slots globally are locked. If an 11th user adds a channel with only 5 videos, they will sit in the "Queued" state for 45 minutes waiting for a worker to free up.

---

## 3. Recommended Architecture Overhaul

To fix this, we need to decouple "Fast Initial Value" from "Deep Historical Backfill."

### A. The "Shallow" Fast-Sync (Primary Queue)
When a user adds a channel, the primary `sync_creator` task should **only fetch the first 2 pages (100 videos).**
- This takes ~5-10 seconds.
- The channel is immediately marked `idle` and appears densely populated in the user's Next.js UI almost instantly.
- The worker concurrency slot is freed up in 10 seconds, keeping the queue completely devoid of traffic jams.

### B. The "Deep" Backfill (Background Queue)
If the channel has more than 100 videos, the fast-sync task triggers a secondary Celery task (`backfill_creator.delay()`). 
- This task is routed to a strictly separated Celery queue (e.g., `queue='backfill'`).
- We assign dedicated Celery workers to *only* listen to the `backfill` queue running at low priority.
- This worker can take 45 hours if it wants to—it will never block a new user from instantly seeing their newly added channel.

### C. Outlier Pipeline Detachment
Currently, Outlier calculation is locked at the trailing end of the 45-minute ingest loop. 
- Math operations (calculating medians and multiplier bait triggers) are CPU bound, while fetching paginated APIs is I/O bound.
- **Fix:** Remove step 10 from `sync_creator.py`. Move it to a separate Celery task `compute_outliers.delay(creator_id)`.
- Fire this task whenever a sync (shallow or deep) finishes. This keeps your ingest workers purely focused on moving data, and lets specialized analytics workers handle the math.
