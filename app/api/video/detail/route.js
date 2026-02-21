import { supabase } from "@/lib/supabase";
import { NextResponse } from "next/server";

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);

    const videoId = searchParams.get("videoId");
    const userId = searchParams.get("userId");

    if (!videoId) {
      return NextResponse.json({ error: "videoId is required" }, { status: 400 });
    }

    if (!userId) {
      return NextResponse.json({ error: "userId is required" }, { status: 400 });
    }

    const userIdNum = Number(userId);
    if (!Number.isFinite(userIdNum)) {
      return NextResponse.json({ error: "invalid userId" }, { status: 400 });
    }

    // Step 1: verify this video belongs to a creator user follows
    const { data: mapping, error: mapErr } = await supabase
      .from("user_creators")
      .select("creator_id")
      .eq("user_id", userIdNum);

    if (mapErr) {
      return NextResponse.json({ error: mapErr.message }, { status: 500 });
    }

    const creatorIds = (mapping || []).map((m) => m.creator_id).filter(Boolean);

    if (!creatorIds.length) {
      return NextResponse.json({ error: "No creators mapped for this user" }, { status: 404 });
    }

    // Step 2: get metric row for this video
    const { data: metricRow, error: metricErr } = await supabase
      .from("video_metrics")
      .select("id, creator_id, platform, published_at, views, likes, comments")
      .eq("id", videoId)
      .in("creator_id", creatorIds)
      .maybeSingle();

    if (metricErr) {
      return NextResponse.json({ error: metricErr.message }, { status: 500 });
    }

    if (!metricRow) {
      // FALLBACK: If not in DB, try to fetch from YouTube directly if platform is youtube
      // (Since research results are YouTube videos)
      try {
        const apiKey = process.env.YOUTUBE_API_KEY;
        if (!apiKey) throw new Error("YOUTUBE_API_KEY missing");

        const ytUrl = `https://www.googleapis.com/youtube/v3/videos?part=snippet,statistics&id=${videoId}&key=${apiKey}`;
        const ytRes = await fetch(ytUrl);
        const ytData = await ytRes.json();

        if (ytData.items && ytData.items.length > 0) {
          const item = ytData.items[0];
          return NextResponse.json({
            id: videoId,
            creator_id: null,
            platform: "youtube",
            published_at: item.snippet.publishedAt,
            views: parseInt(item.statistics.viewCount || 0),
            likes: parseInt(item.statistics.likeCount || 0),
            comments: parseInt(item.statistics.commentCount || 0),
            title: item.snippet.title,
            description: item.snippet.description,
            thumbnail_url: item.snippet.thumbnails.maxres?.url || item.snippet.thumbnails.high?.url,
            channelTitle: item.snippet.channelTitle,
            analysis_data: {},
            has_content: true,
            is_external: true
          });
        }
      } catch (e) {
        console.error("YouTube fallback failed:", e);
      }

      return NextResponse.json({ error: "Video not found" }, { status: 404 });
    }

    // Step 3: get content row (if exists)
    const { data: contentRow, error: contentErr } = await supabase
      .from("video_content")
      .select("video_id, title, description, thumbnail_url, analysis_data")
      .eq("video_id", videoId)
      .maybeSingle();

    if (contentErr) {
      return NextResponse.json({ error: contentErr.message }, { status: 500 });
    }

    return NextResponse.json({
      id: metricRow.id,
      creator_id: metricRow.creator_id,
      platform: metricRow.platform,
      published_at: metricRow.published_at,

      views: metricRow.views || 0,
      likes: metricRow.likes || 0,
      comments: metricRow.comments || 0,

      title: contentRow?.title || null,
      description: contentRow?.description || null,
      thumbnail_url: contentRow?.thumbnail_url || null,
      analysis_data: contentRow?.analysis_data || {},
      has_content: Boolean(contentRow),
      is_analyzed: false, // Default
    });

    // Step 4: check if user already analyzed this
    const { data: userMapping } = await supabase
      .from("user_video_analysis")
      .select("user_id")
      .eq("user_id", userIdNum)
      .eq("video_id", videoId)
      .maybeSingle();

    const responseData = {
      id: metricRow.id,
      creator_id: metricRow.creator_id,
      platform: metricRow.platform,
      published_at: metricRow.published_at,

      views: metricRow.views || 0,
      likes: metricRow.likes || 0,
      comments: metricRow.comments || 0,

      title: contentRow?.title || null,
      description: contentRow?.description || null,
      thumbnail_url: contentRow?.thumbnail_url || null,
      analysis_data: contentRow?.analysis_data || {},
      has_content: Boolean(contentRow),
      is_analyzed: Boolean(userMapping),
    };

    return NextResponse.json(responseData);
  } catch (err) {
    return NextResponse.json(
      { error: err.message || "Failed to fetch video detail" },
      { status: 500 }
    );
  }
}
