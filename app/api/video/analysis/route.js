import { supabase } from "@/lib/supabase";
import { NextResponse } from "next/server";
import { extractVideoId } from "@/lib/extractVideoId";

/**
 * GET /api/video/analysis?videoId=xxx&userId=yyy&platform=youtube|tiktok|instagram
 *
 * Lookup strategy (in order):
 *  1. Check user_video_analysis for this user-video mapping (exact match).
 *  2. Fall back to video_analysis directly — handles globally cached analyses
 *     or analyses done before the mapping table was wired up.
 *
 * Both lookups try the clean extracted ID first, then a URL-pattern match
 * to handle legacy rows where the full URL was stored as video_id.
 *
 * Returns 404 { exists: false } only when no analysis exists at all.
 * Does NOT trigger any AI — purely DB reads.
 */
export async function GET(request) {
    const { searchParams } = new URL(request.url);
    const rawVideoId = searchParams.get("videoId");
    const userId = searchParams.get("userId");
    const platform = searchParams.get("platform") || "youtube";

    if (!rawVideoId) {
        return NextResponse.json({ error: "videoId is required" }, { status: 400 });
    }

    // Normalise the incoming ID so it matches how the analyze routes save it
    const videoId = extractVideoId(rawVideoId, platform);

    // ── Step 1: Check user-specific mapping ───────────────────────────────────
    if (userId && !isNaN(Number(userId))) {
        const userIdNum = Number(userId);

        // Try exact match first
        const { data: mapping } = await supabase
            .from("user_video_analysis")
            .select("video_id")
            .eq("user_id", userIdNum)
            .eq("video_id", videoId)
            .maybeSingle();

        if (mapping) {
            const analysis = await fetchAnalysisContent(videoId);
            if (analysis) return NextResponse.json(analysis);
        }

        // Try partial/URL match — legacy rows may have the full URL stored
        if (!mapping) {
            const { data: fuzzyMapping } = await supabase
                .from("user_video_analysis")
                .select("video_id")
                .eq("user_id", userIdNum)
                .ilike("video_id", `%${videoId}%`)
                .maybeSingle();

            if (fuzzyMapping) {
                const analysis = await fetchAnalysisContent(fuzzyMapping.video_id);
                if (analysis) return NextResponse.json(analysis);
            }
        }
    }

    // ── Step 2: Global fallback ───────────────────────────────────────────────
    // Content Studio already relies on globally cached video analysis to avoid
    // reprocessing the same source video. For the read-only preview, use the
    // same saved record if it exists.
    const globalAnalysis = await fetchAnalysisContent(videoId);
    if (globalAnalysis) {
        return NextResponse.json(globalAnalysis);
    }

    // Nothing found anywhere
    return NextResponse.json({ exists: false }, { status: 404 });
}

async function fetchAnalysisContent(videoId) {
    const { data, error } = await supabase
        .from("video_analysis")
        .select(
            "hook_analysis, structure_analysis, style_analysis, comprehensive_analysis, visual_summary, audio_summary, transcript"
        )
        .eq("video_id", videoId)
        .maybeSingle();

    if (
        error ||
        !data ||
        !(
            data.hook_analysis ||
            data.structure_analysis ||
            data.style_analysis ||
            data.comprehensive_analysis ||
            data.visual_summary ||
            data.audio_summary ||
            data.transcript
        )
    ) {
        return null;
    }

    return {
        exists: true,
        analysis: {
            hook: data.hook_analysis,
            structure: data.structure_analysis,
            style: data.style_analysis,
            topInsight: data.comprehensive_analysis,
            visualSummary: data.visual_summary || "",
            audioSummary: data.audio_summary || "",
            cached: true,
        },
        fullText: data.transcript || "",
    };
}
