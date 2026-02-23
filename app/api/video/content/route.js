import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import { fetchVideoContent } from '@/lib/platformSync.js';
import { analyzeVideosForCreator } from '@/lib/backendAnalytics';

const VIRAL_THRESHOLD = 3.0;
const VIRAL_MIN_VIEWS = 2000;

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const videoId = searchParams.get('videoId');
    const platform = searchParams.get('platform');

    if (!videoId || !platform) {
      return NextResponse.json(
        { error: 'videoId and platform are required' },
        { status: 400 }
      );
    }

    // 1) if exists already -> return
    const { data: existing, error: existErr } = await supabase
      .from('video_content')
      .select('video_id, title, description, thumbnail_url, analysis_data')
      .eq('video_id', videoId)
      .maybeSingle();

    if (existErr) {
      return NextResponse.json({ error: existErr.message }, { status: 500 });
    }

    if (existing?.title && existing?.thumbnail_url && existing?.analysis_data?.outlier) {
      return NextResponse.json({
        videoId,
        title: existing.title,
        description: existing.description,
        thumbnail_url: existing.thumbnail_url,
        analysis_data: existing.analysis_data || {},
        has_content: true,
      });
    }

    // 2) get metrics row (creatorId is mandatory for analysis)
    const { data: metricRow, error: metricErr } = await supabase
      .from('video_metrics')
      .select('id, creator_id, platform, published_at, views, likes, comments')
      .eq('id', videoId)
      .maybeSingle();

    if (metricErr) {
      return NextResponse.json({ error: metricErr.message }, { status: 500 });
    }
    if (!metricRow?.creator_id) {
      return NextResponse.json(
        { error: 'video_metrics missing for this videoId' },
        { status: 404 }
      );
    }

    const creatorId = metricRow.creator_id;

    // 3) Fetch from platform ONLY when needed
    const fetched = await fetchVideoContent(platform, videoId);

    const title = existing?.title || fetched?.title || null;
    const description = existing?.description || fetched?.description || null;

    // CRITICAL FIX: NEVER let the live scraper overwrite a permanent Cloudflare link!
    let thumbnailUrl = fetched?.thumbnailUrl || existing?.thumbnail_url || null;
    if (existing?.thumbnail_url?.includes("cdn.emulaince.com")) {
      thumbnailUrl = existing.thumbnail_url;
    }

    const hasUseful = Boolean(title || description || thumbnailUrl);

    if (!hasUseful) {
      return NextResponse.json(
        { videoId, has_content: false },
        { status: 200 }
      );
    }

    // 4) upsert into video_content
    const { error: upsertErr } = await supabase
      .from('video_content')
      .upsert(
        [
          {
            video_id: videoId,
            title,
            description,
            thumbnail_url: thumbnailUrl,
            updated_at: new Date().toISOString(),
          },
        ],
        { onConflict: 'video_id' }
      );

    if (upsertErr) {
      return NextResponse.json({ error: upsertErr.message }, { status: 500 });
    }

    // ✅ Refresh metrics if provided by the platform fetch
    if (fetched?.views !== undefined) {
      await supabase
        .from('video_metrics')
        .update({
          views: fetched.views,
          likes: fetched.likes || 0,
          comments: fetched.comments || 0,
          updated_at: new Date().toISOString(),
        })
        .eq('id', videoId);
    }

    // 5) ✅ compute analysis_data backend real
    const { data: creatorRow } = await supabase
      .from('creators')
      .select('subscriber_count')
      .eq('id', creatorId)
      .maybeSingle();

    const subCount = creatorRow?.subscriber_count || 0;

    const { data: metricRows } = await supabase
      .from('video_metrics')
      .select('id, creator_id, published_at, views, likes, comments, platform')
      .eq('creator_id', creatorId)
      .order('published_at', { ascending: false })
      .limit(2500);

    if (metricRows?.length) {
      const analyzed = analyzeVideosForCreator(
        metricRows.map((m) => ({
          id: m.id,
          creatorId: m.creator_id,
          publishedAt: m.published_at,
          views: m.views || 0,
          likes: m.likes || 0,
          comments: m.comments || 0,
          platform: m.platform,
        })),
        subCount,
        VIRAL_THRESHOLD,
        VIRAL_MIN_VIEWS
      );

      const current = analyzed.find((x) => x.id === videoId);

      if (current?.analysis_data) {
        await supabase
          .from('video_content')
          .update({
            analysis_data: current.analysis_data,
            updated_at: new Date().toISOString(),
          })
          .eq('video_id', videoId);
      }
    }

    // 6) return updated
    const { data: finalRow } = await supabase
      .from('video_content')
      .select('video_id, title, description, thumbnail_url, analysis_data')
      .eq('video_id', videoId)
      .maybeSingle();

    return NextResponse.json({
      videoId,
      title: finalRow?.title ?? title,
      description: finalRow?.description ?? description,
      thumbnail_url: finalRow?.thumbnail_url ?? thumbnailUrl,
      analysis_data: finalRow?.analysis_data || {},
      has_content: true,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err.message || 'Failed to fetch content' },
      { status: 500 }
    );
  }
}
