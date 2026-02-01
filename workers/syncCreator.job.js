import { supabase } from "../lib/supabase.js";
import {
  fetchCreatorStats,
  fetchCreatorVideoPage,
  fetchVideoMetrics,
} from "../lib/platformSync.js";
import { analyzeVideosForCreator } from "../lib/backendAnalytics.js";

console.log("[worker] YOUTUBE_API_KEY?", !!process.env.YOUTUBE_API_KEY);
console.log("[worker] SCRAPECREATORS_API_KEY?", !!process.env.SCRAPECREATORS_API_KEY);

const VIRAL_THRESHOLD = 3.0;
const VIRAL_MIN_VIEWS = 2000;

function shouldStoreContent(index, totalExpected) {
  if (!totalExpected || totalExpected <= 0) return index < 50;
  const tenPercent = Math.ceil(totalExpected * 0.1);
  const cap = Math.min(Math.max(tenPercent, 50), 300);
  return index < cap;
}

export async function syncCreatorJob({ creatorId, platform, name, handle }) {
  console.log("[worker] syncCreatorJob start", { creatorId, platform, name, handle });

  if (!creatorId || !platform) {
    throw new Error("creatorId and platform required");
  }

  console.log("[worker] Checking for existing sync in progress...");
  const { data: creatorRow, error: creatorRowErr } = await supabase
    .from("creators")
    .select("sync_in_progress, subscriber_count, name, handle")
    .eq("id", creatorId)
    .maybeSingle();

  if (creatorRowErr) {
    console.log("[worker] failed to read creator sync flag", creatorRowErr.message);
  } else {
    console.log("[worker] Creator row fetched", creatorRow);
  }

  if (creatorRow?.sync_in_progress) {
    console.log("[worker] already syncing -> skip", creatorId);
    return { skipped: true };
  }

  console.log("[worker] Ensuring creator exists in DB...");
  const upsertPayload = {
    id: creatorId,
    platform,
    name: name || creatorRow?.name || `User ${creatorId}`,
    handle: handle || creatorRow?.handle || null,
    updated_at: new Date().toISOString(),
  };

  const { error: ensureCreatorErr } = await supabase
    .from("creators")
    .upsert([upsertPayload], { onConflict: "id" });

  if (ensureCreatorErr) {
    throw new Error(`Failed to ensure creator exists: ${ensureCreatorErr.message}`);
  }

  console.log("[worker] Marking creator as syncing...");
  await supabase
    .from("creators")
    .update({
      sync_status: "syncing",
      sync_in_progress: true,
      sync_error: null,
      last_sync_status: "syncing",
      last_sync_at: new Date().toISOString(),
    })
    .eq("id", creatorId);

  try {
    const syncId =
      platform === "instagram" || platform === "tiktok"
        ? creatorRow?.handle || creatorRow?.name || handle || name || creatorId
        : creatorId;

    console.log(`[worker] [${platform}] sync started using identifier: ${syncId}`);

    const stats = await fetchCreatorStats(platform, syncId);

    console.log("[worker] stats fetched", {
      creatorId,
      subscriberCount: stats?.subscriberCount,
      videoCount: stats?.videoCount,
    });

    await supabase
      .from("creators")
      .update({
        subscriber_count: stats.subscriberCount || 0,
        total_video_count: stats.videoCount || 0,
        last_metrics_sync: new Date().toISOString(),
      })
      .eq("id", creatorId);

    let processed = 0;
    let pageToken = null;
    let pageCount = 0;

    while (true) {
      pageCount += 1;

      if (pageCount > 200) {
        console.log("[worker] safety stop: max pages reached");
        break;
      }

      const page = await fetchCreatorVideoPage(platform, syncId, pageToken);

      const pageVideoIds = (page?.videos || []).map((v) => v?.id).filter(Boolean);

      console.log("[worker] page fetched", {
        creatorId,
        pageCount,
        idsCount: pageVideoIds.length,
        hasNext: !!page?.nextPageToken,
      });

      if (!pageVideoIds.length) break;

      const metrics = await fetchVideoMetrics(platform, pageVideoIds);

      if (!metrics?.length) {
        if (!page?.nextPageToken) break;
        pageToken = page.nextPageToken;
        continue;
      }

      const metricsRows = metrics.map((m) => ({
        id: m.id,
        creator_id: creatorId,
        platform,
        published_at: m.publishedAt || null,
        views: m.views || 0,
        likes: m.likes || 0,
        comments: m.comments || 0,
        updated_at: new Date().toISOString(),
      }));

      const { error: metricsErr } = await supabase
        .from("video_metrics")
        .upsert(metricsRows, { onConflict: "id" });

      if (metricsErr) {
        throw new Error(`video_metrics upsert failed: ${metricsErr.message}`);
      }

      const metricIdSet = new Set(metricsRows.map((r) => r.id));

      const contentUpsertRows = [];
      for (let i = 0; i < metrics.length; i++) {
        const m = metrics[i];
        if (!m?.id) continue;
        if (!metricIdSet.has(m.id)) continue;

        if (
          platform !== "instagram" &&
          platform !== "tiktok" &&
          !shouldStoreContent(processed + i, stats.videoCount)
        ) {
          continue;
        }

        contentUpsertRows.push({
          video_id: m.id,
          title: m.title || null,
          description: m.description || null,
          thumbnail_url: m.thumbnailUrl || null,
          analysis_data: {},
          updated_at: new Date().toISOString(),
        });
      }

      if (contentUpsertRows.length) {
        const { error: contentErr } = await supabase
          .from("video_content")
          .upsert(contentUpsertRows, { onConflict: "video_id" });

        if (contentErr) {
          throw new Error(`video_content upsert failed: ${contentErr.message}`);
        }
      }

      processed += pageVideoIds.length;

      await supabase
        .from("creators")
        .update({
          latest_video_id_seen: metrics?.[0]?.id || null,
          latest_video_published_at_seen: metrics?.[0]?.publishedAt || null,
          last_content_sync: new Date().toISOString(),
          last_sync_at: new Date().toISOString(),
        })
        .eq("id", creatorId);

      if (!page?.nextPageToken) break;
      if (stats.videoCount && processed >= stats.videoCount) break;

      pageToken = page.nextPageToken;
    }

    try {
      console.log("[worker] computing analysis_data...", { creatorId });

      const subscriberCount = stats?.subscriberCount || creatorRow?.subscriber_count || 0;

      const { data: metricRows, error: metricFetchErr } = await supabase
        .from("video_metrics")
        .select("id, creator_id, platform, published_at, views, likes, comments")
        .eq("creator_id", creatorId)
        .order("published_at", { ascending: false })
        .limit(2500);

      if (metricFetchErr) throw new Error(metricFetchErr.message);

      const metricVideoIds = (metricRows || []).map((r) => r.id).filter(Boolean);

      if (metricVideoIds.length) {
        const { data: existingContent, error: contentFetchErr } = await supabase
          .from("video_content")
          .select("video_id")
          .in("video_id", metricVideoIds);

        if (contentFetchErr) throw new Error(contentFetchErr.message);

        const existingContentSet = new Set((existingContent || []).map((r) => r.video_id));

        const analyzerVideos = (metricRows || []).map((m) => ({
          id: m.id,
          creatorId: m.creator_id,
          platform: m.platform,
          publishedAt: m.published_at,
          views: m.views || 0,
          likes: m.likes || 0,
          comments: m.comments || 0,
        }));

        const analyzed = analyzeVideosForCreator(
          analyzerVideos,
          subscriberCount,
          VIRAL_THRESHOLD,
          VIRAL_MIN_VIEWS
        );

        const toUpdate = analyzed
          .filter((a) => existingContentSet.has(a.id))
          .map((a) => ({
            video_id: a.id,
            analysis_data: a.analysis_data,
            updated_at: new Date().toISOString(),
          }));

        if (toUpdate.length) {
          const { error: updateErr } = await supabase
            .from("video_content")
            .upsert(toUpdate, { onConflict: "video_id" });

          if (updateErr) throw new Error(updateErr.message);
        }
      }
    } catch (analysisErr) {
      console.log("[worker] analysis compute failed (non-fatal)", analysisErr?.message || analysisErr);
    }

    await supabase
      .from("creators")
      .update({
        sync_status: "idle",
        sync_in_progress: false,
        last_full_sync: new Date().toISOString(),
        last_sync_status: "completed",
        sync_error: null,
      })
      .eq("id", creatorId);

    console.log("[worker] sync completed", { creatorId, processed });

    return { ok: true, processed };
  } catch (err) {
    const msg = err?.message || "Sync failed";

    console.log("[worker] sync failed", { creatorId, error: msg });

    await supabase
      .from("creators")
      .update({
        sync_status: "failed",
        sync_in_progress: false,
        sync_error: msg,
        last_sync_status: "failed",
        last_sync_error: msg,
        last_sync_at: new Date().toISOString(),
      })
      .eq("id", creatorId);

    throw err;
  }
}
