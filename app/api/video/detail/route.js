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
    });
  } catch (err) {
    return NextResponse.json(
      { error: err.message || "Failed to fetch video detail" },
      { status: 500 }
    );
  }
}
