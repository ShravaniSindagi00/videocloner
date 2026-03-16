import { supabase } from "@/lib/supabase";
import { NextResponse } from "next/server";
import { requireAuth } from '@/lib/server-auth';

/**
 * Returns the set of creator_ids the authenticated user is authorized to manage.
 */
async function getAuthorizedCreatorIds(userId) {
  const { data, error } = await supabase
    .from("user_creators")
    .select("creator_id")
    .eq("user_id", userId);

  if (error) throw error;
  return new Set((data || []).map((m) => String(m.creator_id)).filter(Boolean));
}

/**
 * Helpers
 */
function normalizePlatform(p) {
  if (!p) return null;
  const v = String(p).toLowerCase();
  if (v === "all") return null;
  return v;
}

function normalizeDateRange(dateRange) {
  if (!dateRange) return null;
  const v = String(dateRange);
  if (v === "All" || v === "all") return null;
  return v;
}

function getCutoffISO(dateRange) {
  const now = new Date();
  let cutoff = null;

  if (dateRange === "24h") cutoff = new Date(now.getTime() - 24 * 60 * 60 * 1000);
  else if (dateRange === "7d") cutoff = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  else if (dateRange === "30d") cutoff = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
  else if (dateRange === "3m") cutoff = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);

  return cutoff ? cutoff.toISOString() : null;
}

function parseLimit(value, fallback = 20) {
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0) return fallback;
  return Math.min(n, 50); // safety cap
}

function isTruthyParam(v) {
  if (v === null || v === undefined) return false;
  if (v === false) return false;
  const s = String(v).toLowerCase();
  return s !== "false" && s !== "0" && s !== "";
}

/**
 * GET /api/video
 *
 * Cursor-based pagination:
 * - sort=date => published_at, id
 * - sort=views => views, published_at, id
 */
export async function GET(request) {
  try {
    const auth = await requireAuth(request);
    if (auth.error) {
      return auth.error;
    }

    const { searchParams } = new URL(request.url);

    const userId = auth.userId;

    const limit = parseLimit(searchParams.get("limit"), 20);

    // Filters
    const platform = normalizePlatform(searchParams.get("platform"));
    const dateRange = normalizeDateRange(searchParams.get("dateRange"));
    const search = searchParams.get("search");
    const channel = searchParams.get("channel");
    const outliersOnly = searchParams.get("outliersOnly");
    const watchlist = searchParams.get("watchlist");
    const sort = searchParams.get("sort") || "date";
    const sortDirection = searchParams.get("sortDirection") || "desc";
    const isAsc = sortDirection === "asc";

    // Cursor values
    const cursorPublishedAt = searchParams.get("cursorPublishedAt");
    const cursorVideoId = searchParams.get("cursorVideoId");
    const cursorViews = searchParams.get("cursorViews"); // only used for sort=views
    const cursorEngagement = searchParams.get("cursorEngagement"); // only used for sort=engagement

    // Get user's creators
    const { data: mapping, error: mapErr } = await supabase
      .from("user_creators")
      .select("creator_id")
      .eq("user_id", userId);

    if (mapErr) {
      console.error("Mapping error:", mapErr);
      return NextResponse.json({ error: mapErr.message }, { status: 500 });
    }

    let creatorIds = (mapping || []).map((m) => String(m.creator_id)).filter(Boolean);

    // Watchlist filter - filter creators by watchlist
    if (watchlist) {
      const { data: watchlistData, error: watchlistErr } = await supabase
        .from("watchlists_data")
        .select("creator_id")
        .eq("user_id", userId)
        .eq("watchlist_name", watchlist);

      if (watchlistErr) {
        return NextResponse.json({ error: watchlistErr.message }, { status: 500 });
      }

      const watchlistCreatorIds = (watchlistData || [])
        .map((w) => String(w.creator_id))
        .filter(Boolean);

      // Filter user's creators to only include those in the watchlist
      creatorIds = creatorIds.filter((id) => watchlistCreatorIds.includes(id));
    }

    // Channel filter
    if (channel) {
      if (creatorIds.includes(String(channel))) creatorIds = [String(channel)];
      else creatorIds = [];
    }

    if (!creatorIds.length) {
      return NextResponse.json({
        data: [],
        limit,
        cursor: null,
        nextCursor: null,
        hasMore: false,
      });
    }

    /**
     * 2) Search pre-filter; outliers use post-filter
     */
    let contentMatchedVideoIds = null;

    if (search) {
      let contentFilter = supabase
        .from("video_content")
        .select("video_id")
        .ilike("title", `%${search}%`);

      const { data: contentMatches, error: contentMatchErr } = await contentFilter;

      if (contentMatchErr) {
        console.error("Content filter error:", contentMatchErr);
      } else {
        contentMatchedVideoIds = (contentMatches || []).map((v) => v.video_id).filter(Boolean);
        if (!contentMatchedVideoIds.length) {
          return NextResponse.json({
            data: [],
            limit,
            cursor: cursorPublishedAt ? { cursorPublishedAt, cursorVideoId, cursorViews, cursorEngagement } : null,
            nextCursor: null,
            hasMore: false,
          });
        }
      }
    }

    /**
     * 3) Build metrics query
     */
    let metricsQuery = supabase
      .from("video_metrics")
      .select("id, creator_id, platform, published_at, views, likes, comments")
      .in("creator_id", creatorIds);

    if (platform) {
      metricsQuery = metricsQuery.eq("platform", platform);
    }

    // date range cutoff
    if (dateRange) {
      const cutoffISO = getCutoffISO(dateRange);
      if (cutoffISO) {
        metricsQuery = metricsQuery.gte("published_at", cutoffISO);
      }
    }

    // Overfetch to mitigate starvation during syncs
    // For engagement sorting, fetch a much larger dataset since we need to sort in-memory
    const overfetchLimit = sort === "engagement" 
      ? 1000  // Fetch up to 1000 videos for engagement sorting
      : Math.min(limit * 3, 150);
    let hasContentFilter = false;

    if (Array.isArray(contentMatchedVideoIds)) {
      const fetchLimit = Math.max(overfetchLimit, contentMatchedVideoIds.length);
      metricsQuery = metricsQuery
        .in("id", contentMatchedVideoIds)
        .limit(fetchLimit);
      hasContentFilter = true;
    }

    /**
     * 4) Sorting + Keyset pagination
     */
    if (sort === "views") {
      // Sort by views, then published_at, then id
      metricsQuery = metricsQuery
        .order("views", { ascending: isAsc, nullsFirst: false })
        .order("published_at", { ascending: isAsc })
        .order("id", { ascending: isAsc });

      // Keyset cursor for views sorting
      if (cursorViews && cursorPublishedAt && cursorVideoId) {
        const op = isAsc ? "gt" : "lt";
        const orExpr = [
          `views.${op}.${cursorViews}`,
          `and(views.eq.${cursorViews},published_at.${op}.${cursorPublishedAt})`,
          `and(views.eq.${cursorViews},published_at.eq.${cursorPublishedAt},id.${op}.${cursorVideoId})`,
        ].join(",");

        metricsQuery = metricsQuery.or(orExpr);
      }
    } else if (sort === "engagement") {
      // For engagement, we need to fetch ALL data and sort in-memory
      // since engagement rate is a computed value: (likes + comments) / views
      // Don't apply cursor at database level - we'll do it after sorting
      metricsQuery = metricsQuery
        .order("published_at", { ascending: false })
        .order("id", { ascending: false });
    } else {
      // Default sort = date
      metricsQuery = metricsQuery
        .order("published_at", { ascending: isAsc })
        .order("id", { ascending: isAsc });

      // Keyset cursor for date sorting
      if (cursorPublishedAt && cursorVideoId) {
        const op = isAsc ? "gt" : "lt";
        const orExpr = [
          `published_at.${op}.${cursorPublishedAt}`,
          `and(published_at.eq.${cursorPublishedAt},id.${op}.${cursorVideoId})`,
        ].join(",");

        metricsQuery = metricsQuery.or(orExpr);
      }
    }

    // Only apply overfetch limit if we haven't already set a custom limit for content filtering
    if (!hasContentFilter) {
      metricsQuery = metricsQuery.limit(overfetchLimit);
    }

    const { data: metricsRows, error: metricsErr } = await metricsQuery;

    if (metricsErr) {
      console.error("Metrics Error:", metricsErr);
      return NextResponse.json({ error: metricsErr.message }, { status: 500 });
    }

    const rows = metricsRows || [];
    const videoIds = rows.map((v) => v.id).filter(Boolean);

    if (!videoIds.length) {
      return NextResponse.json({
        data: [],
        limit,
        cursor:
          cursorPublishedAt
            ? { cursorPublishedAt, cursorVideoId, cursorViews, cursorEngagement }
            : null,
        nextCursor: null,
        hasMore: false,
      });
    }

    /**
     * 5) Fetch content for these videos
     */
    const { data: contentRows, error: contentErr } = await supabase
      .from("video_content")
      .select("video_id, title, description, thumbnail_url, analysis_data")
      .in("video_id", videoIds);

    if (contentErr) {
      console.error("Content fetch error:", contentErr);
      return NextResponse.json({ error: contentErr.message }, { status: 500 });
    }

    const contentMap = new Map();
    for (const row of contentRows || []) {
      contentMap.set(row.video_id, row);
    }

    const merged = rows.map((m) => {
      const content = contentMap.get(m.id);
      const views = m.views || 0;
      const likes = m.likes || 0;
      const comments = m.comments || 0;
      
      // Calculate engagement rate: (likes + comments) / views
      const engagementRate = views > 0 ? (likes + comments) / views : 0;

      return {
        id: m.id,
        creator_id: m.creator_id,
        platform: m.platform,
        published_at: m.published_at,

        views: views,
        likes: likes,
        comments: comments,
        _engagementRate: engagementRate, // Internal use only for sorting (not sent to frontend)

        title: content?.title || null,
        description: content?.description || null,
        thumbnail_url: content?.thumbnail_url || null,
        analysis_data: content?.analysis_data || {},
        has_content: !!content,
      };
    });

    // Guard rail: only show videos with completed analysis
    let filtered = merged.filter((video) => video.analysis_data?.outlier !== undefined);

    // Apply outlier filter
    if (isTruthyParam(outliersOnly)) {
      const desired = String(outliersOnly).toLowerCase();
      filtered = filtered.filter((video) => {
        const cls = String(video.analysis_data?.outlier || '').toLowerCase();
        if (desired === 'true') return !!cls;
        return cls === desired;
      });
    }

    // Sort by engagement rate if requested
    if (sort === "engagement") {
      filtered.sort((a, b) => {
        const diff = isAsc 
          ? a._engagementRate - b._engagementRate 
          : b._engagementRate - a._engagementRate;
        
        // If engagement rates are equal, sort by published_at as tiebreaker
        if (diff === 0) {
          const dateA = new Date(a.published_at).getTime();
          const dateB = new Date(b.published_at).getTime();
          return isAsc ? dateA - dateB : dateB - dateA;
        }
        return diff;
      });

      // Apply cursor filtering for engagement sorting
      if (cursorEngagement && cursorPublishedAt && cursorVideoId) {
        const cursorEngNum = parseFloat(cursorEngagement);
        filtered = filtered.filter((video) => {
          if (isAsc) {
            // For ascending: show videos with engagement > cursor, or same engagement but later date/id
            if (video._engagementRate > cursorEngNum) return true;
            if (video._engagementRate === cursorEngNum) {
              if (new Date(video.published_at) > new Date(cursorPublishedAt)) return true;
              if (video.published_at === cursorPublishedAt && video.id > cursorVideoId) return true;
            }
            return false;
          } else {
            // For descending: show videos with engagement < cursor, or same engagement but earlier date/id
            if (video._engagementRate < cursorEngNum) return true;
            if (video._engagementRate === cursorEngNum) {
              if (new Date(video.published_at) < new Date(cursorPublishedAt)) return true;
              if (video.published_at === cursorPublishedAt && video.id < cursorVideoId) return true;
            }
            return false;
          }
        });
      }
    }

    const dataPage = filtered.slice(0, limit);

    // Remove internal _engagementRate field before sending to frontend
    const cleanedDataPage = dataPage.map(video => {
      const { _engagementRate, ...rest } = video;
      return rest;
    });

    /**
     * 6) Next cursor
     */
    const last = dataPage[dataPage.length - 1];
    const nextCursor = last
      ? {
        cursorPublishedAt: last.published_at,
        cursorVideoId: last.id,
        cursorViews: sort === "views" ? String(last.views || 0) : undefined,
        cursorEngagement: sort === "engagement" ? String(last._engagementRate) : undefined,
      }
      : null;

    return NextResponse.json({
      data: cleanedDataPage,
      limit,
      cursor:
        cursorPublishedAt
          ? { cursorPublishedAt, cursorVideoId, cursorViews, cursorEngagement }
          : null,
      nextCursor,
      hasMore: sort === "engagement" 
        ? filtered.length > limit  // For engagement, check if there are more filtered items
        : filtered.length > limit || rows.length === overfetchLimit,
    });
  } catch (err) {
    console.error("API Error:", err);
    return NextResponse.json(
      { error: err?.message || "Failed to fetch videos" },
      { status: 500 }
    );
  }
}

/**
 * CRUD routes
 * (kept from your code but you should consider splitting into /api/videos/[id])
 */

export async function POST(request) {
  try {
    const auth = await requireAuth(request);
    if (auth.error) return auth.error;

    const body = await request.json();

    const {
      id,
      creator_id,
      title,
      description,
      platform,
      published_at,
      thumbnail_url,
      views,
      likes,
      comments,
      analysis_data,
    } = body;

    if (!id || !platform) {
      return NextResponse.json(
        { error: "Video ID and Platform are required" },
        { status: 400 }
      );
    }

    // Verify the user owns this creator
    if (creator_id) {
      const authorizedIds = await getAuthorizedCreatorIds(auth.userId);
      if (!authorizedIds.has(String(creator_id))) {
        return NextResponse.json(
          { error: "You do not have permission to add videos for this creator" },
          { status: 403 }
        );
      }
    }

    const { data, error } = await supabase
      .from("videos")
      .upsert([
        {
          id,
          creator_id,
          title,
          description,
          platform,
          published_at,
          thumbnail_url,
          views: views || 0,
          likes: likes || 0,
          comments: comments || 0,
          analysis_data: analysis_data || {},
          updated_at: new Date().toISOString(),
        },
      ])
      .select();

    if (error) {
      console.error("Error creating video:", error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(data?.[0] || null, { status: 201 });
  } catch (err) {
    console.error("Error processing request:", err);
    return NextResponse.json({ error: "Invalid request" }, { status: 500 });
  }
}

export async function PUT(request) {
  try {
    const auth = await requireAuth(request);
    if (auth.error) return auth.error;

    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    const body = await request.json();

    if (!id) {
      return NextResponse.json({ error: "Video ID is required" }, { status: 400 });
    }

    // Verify the user owns the video's creator
    const { data: video } = await supabase
      .from("videos")
      .select("creator_id")
      .eq("id", id)
      .maybeSingle();

    if (!video) {
      return NextResponse.json({ error: "Video not found" }, { status: 404 });
    }

    const authorizedIds = await getAuthorizedCreatorIds(auth.userId);
    if (!authorizedIds.has(String(video.creator_id))) {
      return NextResponse.json(
        { error: "You do not have permission to update this video" },
        { status: 403 }
      );
    }

    const updates = {
      ...body,
      updated_at: new Date().toISOString(),
    };

    delete updates.id;
    delete updates.creator_id; // Prevent reassigning ownership

    const { data, error } = await supabase
      .from("videos")
      .update(updates)
      .eq("id", id)
      .select();

    if (error) {
      console.error("Error updating video:", error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(data?.[0] || null);
  } catch (err) {
    console.error("Error processing request:", err);
    return NextResponse.json({ error: "Invalid request" }, { status: 500 });
  }
}

export async function DELETE(request) {
  try {
    const auth = await requireAuth(request);
    if (auth.error) return auth.error;

    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ error: "Video ID is required" }, { status: 400 });
    }

    // Verify the user owns the video's creator
    const { data: video } = await supabase
      .from("videos")
      .select("creator_id")
      .eq("id", id)
      .maybeSingle();

    if (!video) {
      return NextResponse.json({ error: "Video not found" }, { status: 404 });
    }

    const authorizedIds = await getAuthorizedCreatorIds(auth.userId);
    if (!authorizedIds.has(String(video.creator_id))) {
      return NextResponse.json(
        { error: "You do not have permission to delete this video" },
        { status: 403 }
      );
    }

    const { error } = await supabase.from("videos").delete().eq("id", id);

    if (error) {
      console.error("Error deleting video:", error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("Error processing delete request:", err);
    return NextResponse.json({ error: "Invalid request" }, { status: 500 });
  }
}

export async function PATCH(request) {
  try {
    const auth = await requireAuth(request);
    if (auth.error) return auth.error;

    const body = await request.json();
    const { videos } = body;

    if (!videos || !Array.isArray(videos)) {
      return NextResponse.json({ error: "Videos array is required" }, { status: 400 });
    }

    // Pre-fetch authorized creator IDs once for the batch
    const authorizedIds = await getAuthorizedCreatorIds(auth.userId);

    // Pre-fetch creator_ids for all referenced video IDs in one query
    const videoIds = videos.map((v) => v?.id).filter(Boolean);
    const { data: videoRows } = await supabase
      .from("videos")
      .select("id, creator_id")
      .in("id", videoIds);

    const videoCreatorMap = new Map();
    for (const row of videoRows || []) {
      videoCreatorMap.set(row.id, String(row.creator_id));
    }

    const updates = await Promise.all(
      videos.map(async (video) => {
        if (!video?.id || !video?.analysis_data) {
          return {
            id: video?.id,
            success: false,
            error: "Missing id or analysis_data",
          };
        }

        // Verify ownership
        const creatorId = videoCreatorMap.get(video.id);
        if (!creatorId || !authorizedIds.has(creatorId)) {
          return {
            id: video.id,
            success: false,
            error: "Video not found or not authorized",
          };
        }

        const { data, error } = await supabase
          .from("videos")
          .update({
            analysis_data: video.analysis_data,
            updated_at: new Date().toISOString(),
          })
          .eq("id", video.id)
          .select();

        if (error) {
          return { id: video.id, success: false, error: error.message };
        }

        if (!data?.length) {
          return { id: video.id, success: false, error: "Video not found in database" };
        }

        return { id: video.id, success: true, data: data[0] };
      })
    );

    const successCount = updates.filter((u) => u.success).length;
    const failed = updates.filter((u) => !u.success);

    return NextResponse.json({
      success: true,
      total: videos.length,
      updated: successCount,
      failed: failed.length,
      failedVideos: failed.slice(0, 10),
      results: updates,
    });
  } catch (err) {
    console.error("Error bulk updating videos:", err);
    return NextResponse.json({ error: "Invalid request" }, { status: 500 });
  }
}
