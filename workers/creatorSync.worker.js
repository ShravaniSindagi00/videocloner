import { supabase } from '../lib/supabase.js';
import { creatorSyncQueue } from '../lib/queue.js';
import {
  fetchCreatorStats,
  fetchCreatorVideoPage,
  fetchVideoMetrics,
} from '../lib/platformSync.js';

import { analyzeVideosForCreator } from '../lib/backendAnalytics.js';

process.on('unhandledRejection', (reason) => {
  console.error('[worker] UNHANDLED REJECTION:', reason);
});

process.on('uncaughtException', (err) => {
  console.error('[worker] UNCAUGHT EXCEPTION:', err);
});


console.log('[worker] YOUTUBE_API_KEY?', !!process.env.YOUTUBE_API_KEY);
console.log('[worker] SCRAPECREATORS_API_KEY?', !!process.env.SCRAPECREATORS_API_KEY);

// ✅ global settings for now
const VIRAL_THRESHOLD = 3.0;
const VIRAL_MIN_VIEWS = 2000;

// store 10% or at least 50, max 300 content videos
function shouldStoreContent(index, totalExpected) {
  if (!totalExpected || totalExpected <= 0) return index < 50;
  const tenPercent = Math.ceil(totalExpected * 0.1);
  const cap = Math.min(Math.max(tenPercent, 50), 300);
  return index < cap;
}

export function registerCreatorSyncWorker() {
  creatorSyncQueue.process('sync_creator', async (job) => {
    const { creatorId, platform, name, handle } = job.data;

    console.log('[worker] JOB RECEIVED', job.id, { creatorId, platform, name, handle });

    if (!creatorId || !platform) {
      console.error('[worker] Missing creatorId or platform', { jobData: job.data });
      throw new Error('creatorId and platform required');
    }

    // 0) Guard: skip duplicate parallel sync
    console.log('[worker] Checking for existing sync in progress...');
    const { data: creatorRow, error: creatorRowErr } = await supabase
      .from('creators')
      .select('sync_in_progress, subscriber_count, name, handle')
      .eq('id', creatorId)
      .maybeSingle();

    if (creatorRowErr) {
      console.log(
        '[worker] failed to read creator sync flag',
        creatorRowErr.message
      );
    } else {
        console.log('[worker] Creator row fetched', { creatorRow });
    }

    if (creatorRow?.sync_in_progress) {
      console.log('[worker] already syncing -> skip', creatorId);
      return { skipped: true };
    }

    // 1) Ensure creator exists (FK safety)
    console.log('[worker] Ensuring creator exists in DB...');
    const upsertPayload = {
      id: creatorId,
      platform,
      name: name || `User ${creatorId}`, // Fallback to satisfy NOT NULL
      handle: handle || null,
      updated_at: new Date().toISOString(),
    };
    
    console.log('[worker] UPSERT PAYLOAD:', JSON.stringify(upsertPayload, null, 2));

    const { error: ensureCreatorErr } = await supabase
      .from('creators')
      .upsert([upsertPayload], { onConflict: 'id' });

    if (ensureCreatorErr) {
        console.error('[worker] Failed to ensure creator exists', ensureCreatorErr);
      throw new Error(
        `Failed to ensure creator exists: ${ensureCreatorErr.message}`
      );
    }
    console.log('[worker] Creator existence ensured');

    // 2) Mark syncing
    console.log('[worker] Marking creator as syncing...');
    await supabase
      .from('creators')
      .update({
        sync_status: 'syncing',
        sync_in_progress: true,
        sync_error: null,
        last_sync_status: 'syncing',
        last_sync_at: new Date().toISOString(),
      })
      .eq('id', creatorId);
    console.log('[worker] Creator marked as syncing');

    try {
      // 3) Fetch creator stats
      const syncId = (platform === 'instagram' || platform === 'tiktok') ? (creatorRow?.handle || creatorRow?.name || name || creatorId) : creatorId;

      console.log(`[worker] [${platform}] sync started using identifier: ${syncId}`);

      console.log(`[worker] Fetching creator stats for ${platform} / ${syncId}...`);
      const stats = await fetchCreatorStats(platform, syncId);

      console.log('[worker] stats fetched', {
        creatorId,
        subscriberCount: stats?.subscriberCount,
        videoCount: stats?.videoCount,
      });

      console.log('[worker] Updating creator stats in DB...');
      const { error: statsUpdateErr } = await supabase
        .from('creators')
        .update({
          subscriber_count: stats.subscriberCount || 0,
          total_video_count: stats.videoCount || 0,
          last_metrics_sync: new Date().toISOString(),
        })
        .eq('id', creatorId);
      
      if (statsUpdateErr) {
          console.error('[worker] Error updating creator stats', statsUpdateErr);
      } else {
          console.log('[worker] Creator stats updated in DB');
      }

      // 4) Page loop
      let processed = 0;
      let pageToken = null;
      let pageCount = 0;

      while (true) {
        pageCount += 1;
        console.log(`[worker] Starting page loop iteration ${pageCount}`);
        
        if (pageCount > 200) {
          console.log('[worker] safety stop: max pages reached');
          break;
        }

        const syncId = (platform === 'instagram' || platform === 'tiktok') ? (creatorRow?.handle || creatorRow?.name || name || creatorId) : creatorId;
        
        console.log(`[worker] Fetching video page ${pageCount} for ${syncId} (token: ${pageToken})...`);
        const page = await fetchCreatorVideoPage(platform, syncId, pageToken);

        const pageVideoIds = (page?.videos || [])
          .map((v) => v?.id)
          .filter(Boolean);

        console.log('[worker] page fetched', {
          creatorId,
          pageCount,
          idsCount: pageVideoIds.length,
          hasNext: !!page?.nextPageToken,
        });

        if (!pageVideoIds.length) {
            console.log('[worker] No video IDs found on this page, breaking loop.');
            break;
        }

        // 5) Fetch metrics for page IDs
        console.log(`[worker] Fetching video metrics for ${pageVideoIds.length} videos...`);
        const metrics = await fetchVideoMetrics(platform, pageVideoIds);

        if (!metrics?.length) {
          console.log(`[worker] [${platform}] no metrics returned for page, moving next`);
          if (!page?.nextPageToken) {
              console.log('[worker] No next page token, breaking loop.');
              break;
          }
          pageToken = page.nextPageToken;
          continue;
        }

        console.log(`[worker] [${platform}] metrics result count:`, metrics.length);

        // 6) Upsert metrics first (this is FK parent now)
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
        
        console.log('[worker] Upserting metrics rows...', { count: metricsRows.length });

        const { error: metricsErr } = await supabase
          .from('video_metrics')
          .upsert(metricsRows, { onConflict: 'id' });

        if (metricsErr) {
          console.error(`[worker] [${platform}] video_metrics upsert ERROR:`, metricsErr);
          throw new Error(`video_metrics upsert failed: ${metricsErr.message}`);
        }

        console.log(`[worker] [${platform}] metrics upserted successfully: ${metricsRows.length}`);

        // 7) FK-safe content insert ONLY for ids that exist in metricsRows
        const metricIdSet = new Set(metricsRows.map((r) => r.id));

        const contentUpsertRows = [];
        for (let i = 0; i < metrics.length; i++) {
          const m = metrics[i];
          if (!m?.id) continue;

          if (!metricIdSet.has(m.id)) continue; // ✅ FK SAFE
          
          // For Instagram and TikTok, we always store content if we have it, as the media/post API is unreliable for hot loads
          if (platform !== 'instagram' && platform !== 'tiktok' && !shouldStoreContent(processed + i, stats.videoCount)) {
            // console.log(`[worker] Skipping content storage for video ${m.id} (index ${processed + i})`); // optional spammy log
            continue;
          }

          contentUpsertRows.push({
            video_id: m.id,
            title: m.title || null,
            description: m.description || null,
            thumbnail_url: m.thumbnailUrl || null,
            analysis_data: {}, // ✅ placeholder; filled later in step 10
            updated_at: new Date().toISOString(),
          });
        }
        
        console.log(`[worker] Prepared ${contentUpsertRows.length} content rows for upsert.`);

        if (contentUpsertRows.length) {
          console.log('[worker] Upserting video_content...');
          const { error: contentErr } = await supabase
            .from('video_content')
            .upsert(contentUpsertRows, { onConflict: 'video_id' });

          if (contentErr) {
            console.error('[worker] video_content upsert failed', contentErr);
            throw new Error(`video_content upsert failed: ${contentErr.message}`);
          }

          console.log('[worker] content upserted', contentUpsertRows.length);
        }

        processed += pageVideoIds.length;
        console.log('[worker] Total processed so far:', processed);

        // 8) Update sync progress
        console.log('[worker] Updating sync progress in DB...');
        await supabase
          .from('creators')
          .update({
            latest_video_id_seen: metrics?.[0]?.id || null,
            latest_video_published_at_seen: metrics?.[0]?.publishedAt || null,
            last_content_sync: new Date().toISOString(),
            last_sync_at: new Date().toISOString(),
          })
          .eq('id', creatorId);
        console.log('[worker] db sync progress updated');

        job.progress({
          creatorId,
          processed,
          total: stats.videoCount || null,
        });

        // stop conditions
        if (!page?.nextPageToken) {
            console.log('[worker] No nextPageToken, breaking loop.');
            break;
        }
        if (stats.videoCount && processed >= stats.videoCount) {
            console.log(`[worker] Reached total video count (${stats.videoCount}), breaking loop.`);
            break;
        }

        pageToken = page.nextPageToken;
        console.log('[worker] Proceeding to next page with token:', pageToken);
      }

      // ✅ 10) Compute REAL analysis_data + outliers and store in DB
      try {
        console.log('[worker] computing analysis_data...', { creatorId });

        const subscriberCount =
          stats?.subscriberCount || creatorRow?.subscriber_count || 0;
        
        console.log('[worker] Fetching recent video_metrics for analysis (limit 2500)...');
        const { data: metricRows, error: metricFetchErr } = await supabase
          .from('video_metrics')
          .select('id, creator_id, platform, published_at, views, likes, comments')
          .eq('creator_id', creatorId)
          .order('published_at', { ascending: false })
          .limit(2500);

        if (metricFetchErr) {
          throw new Error(
            `failed to fetch video_metrics for analysis: ${metricFetchErr.message}`
          );
        }
        console.log(`[worker] Fetched ${metricRows?.length || 0} metric rows for analysis.`);

        const metricVideoIds = (metricRows || []).map((r) => r.id).filter(Boolean);

        if (metricVideoIds.length) {
          console.log('[worker] Fetching corresponding video_content for analysis...');
          const { data: existingContent, error: contentFetchErr } = await supabase
            .from('video_content')
            .select('video_id')
            .in('video_id', metricVideoIds);

          if (contentFetchErr) {
            throw new Error(
              `failed to fetch video_content for analysis: ${contentFetchErr.message}`
            );
          }
          console.log(`[worker] Fetched ${existingContent?.length || 0} existing content rows.`);

          const existingContentSet = new Set(
            (existingContent || []).map((r) => r.video_id)
          );

          const analyzerVideos = (metricRows || []).map((m) => ({
            id: m.id,
            creatorId: m.creator_id,
            platform: m.platform,
            publishedAt: m.published_at,
            views: m.views || 0,
            likes: m.likes || 0,
            comments: m.comments || 0,
          }));

          console.log('[worker] Running analyzeVideosForCreator...');
          const analyzed = analyzeVideosForCreator(
            analyzerVideos,
            subscriberCount,
            VIRAL_THRESHOLD,
            VIRAL_MIN_VIEWS
          );
          console.log(`[worker] Analysis returned ${analyzed.length} items.`);

          const toUpdate = analyzed
            .filter((a) => existingContentSet.has(a.id))
            .map((a) => ({
              video_id: a.id,
              analysis_data: a.analysis_data,
              updated_at: new Date().toISOString(),
            }));
          
          console.log(`[worker] Identified ${toUpdate.length} items to update with analysis data.`);

          if (toUpdate.length) {
            console.log('[worker] Upserting analysis data...');
            const { error: updateErr } = await supabase
              .from('video_content')
              .upsert(toUpdate, { onConflict: 'video_id' });

            if (updateErr) {
              throw new Error(`analysis_data upsert failed: ${updateErr.message}`);
            }
          }

          console.log('[worker] analysis_data updated', {
            creatorId,
            updated: toUpdate.length,
            totalMetrics: analyzed.length,
          });
        } else {
            console.log('[worker] No metric video IDs found for analysis.');
        }
      } catch (analysisErr) {
        console.log(
          '[worker] analysis compute failed (non-fatal)',
          analysisErr?.message || analysisErr
        );
        // Don't fail the whole job if analysis failed
      }

      // 9) done
      console.log('[worker] Marking sync as completed...');
      await supabase
        .from('creators')
        .update({
          sync_status: 'idle',
          sync_in_progress: false,
          last_full_sync: new Date().toISOString(),
          last_sync_status: 'completed',
          sync_error: null,
        })
        .eq('id', creatorId);

      console.log('[worker] sync completed', { creatorId, processed });

      return { ok: true, processed };
    } catch (err) {
      const msg = err?.message || 'Sync failed';

      console.log('[worker] sync failed - caught error', { creatorId, error: msg, stack: err.stack });

      console.log('[worker] Updating creator status to failed...');
      await supabase
        .from('creators')
        .update({
          sync_status: 'failed',
          sync_in_progress: false,
          sync_error: msg,
          last_sync_status: 'failed',
          last_sync_error: msg,
          last_sync_at: new Date().toISOString(),
        })
        .eq('id', creatorId);
        
      console.log('[worker] Creator status updated to failed.');

      throw err;
    }
  });

  console.log('[worker] creator sync worker registered');
}
