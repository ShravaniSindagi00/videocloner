import { supabase } from '../lib/supabase.js';
import { interceptConsole } from '../lib/logger.js';

// Initialize logging for this service
interceptConsole("worker");

import { creatorSyncQueue } from './queue.js';
import {
  fetchCreatorStats,
  fetchCreatorVideoPage,
  fetchVideoMetrics,
} from '../lib/platformSync.js';

import { analyzeVideosForCreator } from '../lib/backendAnalytics.js';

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
    const { creatorId, platform, name } = job.data;

    console.log('[worker] JOB RECEIVED', job.id, { creatorId, platform, name });

    if (!creatorId || !platform) {
      throw new Error('creatorId and platform required');
    }

    // 0) Guard: skip duplicate parallel sync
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
    }

    if (creatorRow?.sync_in_progress) {
      console.log('[worker] already syncing -> skip', creatorId);
      return { skipped: true };
    }

    // 1) Ensure creator exists (FK safety)
    const { error: ensureCreatorErr } = await supabase
      .from('creators')
      .upsert(
        [
          {
            id: creatorId,
            platform,
            name: name || null,
            updated_at: new Date().toISOString(),
          },
        ],
        { onConflict: 'id' }
      );

    if (ensureCreatorErr) {
      throw new Error(
        `Failed to ensure creator exists: ${ensureCreatorErr.message}`
      );
    }

    // 2) Mark syncing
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

    try {
      // 3) Fetch creator stats
      const syncId = (platform === 'instagram' || platform === 'tiktok') ? (creatorRow?.handle || creatorRow?.name || name || creatorId) : creatorId;

      console.log(`[worker] [${platform}] sync started using identifier: ${syncId}`);

      const stats = await fetchCreatorStats(platform, syncId);

      console.log('[worker] stats fetched', {
        creatorId,
        subscriberCount: stats?.subscriberCount,
        videoCount: stats?.videoCount,
      });

      await supabase
        .from('creators')
        .update({
          subscriber_count: stats.subscriberCount || 0,
          total_video_count: stats.videoCount || 0,
          last_metrics_sync: new Date().toISOString(),
        })
        .eq('id', creatorId);

      // 4) Page loop
      let processed = 0;
      let pageToken = null;
      let pageCount = 0;

      while (true) {
        pageCount += 1;
        if (pageCount > 200) {
          console.log('[worker] safety stop: max pages reached');
          break;
        }

        const syncId = (platform === 'instagram' || platform === 'tiktok') ? (creatorRow?.handle || creatorRow?.name || name || creatorId) : creatorId;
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

        if (!pageVideoIds.length) break;

        // 5) Fetch metrics for page IDs
        const metrics = await fetchVideoMetrics(platform, pageVideoIds);

        if (!metrics?.length) {
          console.log(`[worker] [${platform}] no metrics returned for page, moving next`);
          if (!page?.nextPageToken) break;
          pageToken = page.nextPageToken;
          continue;
        }

        console.log(`[worker] [${platform}] metrics count:`, metrics.length);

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
          if (platform !== 'instagram' && platform !== 'tiktok' && !shouldStoreContent(processed + i, stats.videoCount)) continue;

          contentUpsertRows.push({
            video_id: m.id,
            title: m.title || null,
            description: m.description || null,
            thumbnail_url: m.thumbnailUrl || null,
            analysis_data: {}, // ✅ placeholder; filled later in step 10
            updated_at: new Date().toISOString(),
          });
        }

        if (contentUpsertRows.length) {
          const { error: contentErr } = await supabase
            .from('video_content')
            .upsert(contentUpsertRows, { onConflict: 'video_id' });

          if (contentErr) {
            throw new Error(`video_content upsert failed: ${contentErr.message}`);
          }

          console.log('[worker] content upserted', contentUpsertRows.length);
        }

        processed += pageVideoIds.length;

        // 8) Update sync progress
        await supabase
          .from('creators')
          .update({
            latest_video_id_seen: metrics?.[0]?.id || null,
            latest_video_published_at_seen: metrics?.[0]?.publishedAt || null,
            last_content_sync: new Date().toISOString(),
            last_sync_at: new Date().toISOString(),
          })
          .eq('id', creatorId);

        job.progress({
          creatorId,
          processed,
          total: stats.videoCount || null,
        });

        // stop conditions
        if (!page?.nextPageToken) break;
        if (stats.videoCount && processed >= stats.videoCount) break;

        pageToken = page.nextPageToken;
      }

      // ✅ 10) Compute REAL analysis_data + outliers and store in DB
      try {
        console.log('[worker] computing analysis_data...', { creatorId });

        const subscriberCount =
          stats?.subscriberCount || creatorRow?.subscriber_count || 0;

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

        const metricVideoIds = (metricRows || []).map((r) => r.id).filter(Boolean);
        console.log(`[worker] [analysis] found ${metricVideoIds.length} metric rows for creator`);

        if (metricVideoIds.length) {
          const { data: existingContent, error: contentFetchErr } = await supabase
            .from('video_content')
            .select('video_id')
            .in('video_id', metricVideoIds);

          if (contentFetchErr) {
            throw new Error(
              `failed to fetch video_content for analysis: ${contentFetchErr.message}`
            );
          }

          const existingContentSet = new Set(
            (existingContent || []).map((r) => r.video_id)
          );
          console.log(`[worker] [analysis] found ${existingContentSet.size} matching rows in video_content`);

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
          console.log(`[worker] [analysis] analyzed ${analyzed.length} videos`);

          const toUpdate = analyzed
            .filter((a) => existingContentSet.has(a.id))
            .map((a) => ({
              video_id: a.id,
              analysis_data: a.analysis_data,
              updated_at: new Date().toISOString(),
            }));
          console.log(`[worker] [analysis] preparing to update ${toUpdate.length} rows`);

          if (toUpdate.length) {
            const { error: updateErr } = await supabase
              .from('video_content')
              .upsert(toUpdate, { onConflict: 'video_id' });

            if (updateErr) {
              console.error(`[worker] [analysis] update failed: ${updateErr.message}`);
              throw new Error(`analysis_data upsert failed: ${updateErr.message}`);
            }
            console.log(`[worker] [analysis] successfully updated ${toUpdate.length} rows`);
          } else {
            console.warn('[worker] [analysis] no videos found to update in video_content');
          }

          console.log('[worker] analysis_data updated', {
            creatorId,
            updated: toUpdate.length,
            totalMetrics: analyzed.length,
          });
        } else {
          console.warn('[worker] [analysis] no video_metrics found to analyze');
        }
      } catch (analysisErr) {
        console.log(
          '[worker] analysis compute failed (non-fatal)',
          analysisErr?.message || analysisErr
        );
        // Don't fail the whole job if analysis failed
      }

      // 9) done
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

      console.log('[worker] sync failed', { creatorId, error: msg });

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

      throw err;
    }
  });

  console.log('[worker] creator sync worker registered');
}