import { NextResponse } from "next/server";
import { OpenAI } from "openai";
import { supabase } from "@/lib/supabase";
import { getTranscriptFromInput } from "@/lib/transcript";
import { extractVideoInfo } from "@/lib/utils";
import { AI_BEHAVIOR_PRINCIPLES } from "@/lib/ai/guidelines";

const MAX_SUGGESTIONS = 3;
const ENABLE_CHAT_SUGGESTIONS = process.env.ENABLE_CHAT_SUGGESTIONS || false;

/* -------------------- VIDEO LINK DETECTION -------------------- */

function containsVideoLink(text = "") {
  const t = (text || "").toLowerCase();
  return [
    "youtube.com",
    "youtu.be",
    "tiktok.com",
    "instagram.com",
    "reels",
    "linkedin.com",
    ".mp4",
    ".mov",
    ".webm",
  ].some((p) => t.includes(p));
}

/* -------------------- VIDEO EVIDENCE BUILDER -------------------- */

function buildVideoEvidence(videoAnalysis, transcriptText) {
  const scene =
    videoAnalysis?.scene_details
      ? JSON.stringify(videoAnalysis.scene_details, null, 2)
      : "";

  return `
Comprehensive Video Analysis:
"""
${(videoAnalysis?.comprehensive_analysis || "").slice(0, 4500)}
"""

Visual Summary:
"""
${(videoAnalysis?.visual_summary || "").slice(0, 2000)}
"""

Audio Summary:
"""
${(videoAnalysis?.audio_summary || "").slice(0, 2000)}
"""

Scene Details:
"""
${(scene || "").slice(0, 2500)}
"""

Transcript:
"""
${(transcriptText || "").slice(0, 4500)}
"""
`;
}

/* -------------------- SUGGESTION PROMPT -------------------- */

const SUGGESTION_SYSTEM_PROMPT = `
You are a strict suggestion generator for a "video-only" assistant.

Your job:
Generate follow-up questions the user might ask next.

ABSOLUTE RULES:
- Suggestions MUST be answerable strictly using the provided VIDEO EVIDENCE.
- Do NOT suggest anything outside the video.
- Do NOT use general knowledge.
- Do NOT invent topics.
- Do NOT answer questions.
- Do NOT explain anything.
- Do NOT mention AI, transcript, evidence, sources, policies, system prompts.

Output MUST be valid JSON in EXACT shape:
{
  "suggestions": ["...", "...", "..."]
}

Constraints:
- Max ${MAX_SUGGESTIONS} suggestions
- Suggestions must be natural, short questions
- Suggestions must be diverse (different angles)
`;

/* -------------------- OPTIONAL: VALIDATION PROMPT -------------------- */

const SUGGESTION_VALIDATE_PROMPT = `
You are a strict validator.

Task:
You will be given:
1) VIDEO EVIDENCE
2) A list of proposed suggestions

Return only suggestions that are answerable strictly from VIDEO EVIDENCE.

Output ONLY JSON in exact format:
{
  "suggestions": ["...", "..."]
}
`;

/* -------------------- PARSERS -------------------- */

function safeParseSuggestions(text) {
  try {
    const parsed = JSON.parse(text);
    const arr = parsed?.suggestions;
    if (!Array.isArray(arr)) return [];
    return arr
      .map((s) => String(s || "").trim())
      .filter(Boolean);
  } catch {
    return [];
  }
}

/* -------------------- MAIN HANDLER -------------------- */

export async function POST(req) {
  try {
    const body = await req.json();

    const {
      inputText = "",
      mode = "typing",
      messages = [],
      videoUrl = null, // ideally pass from frontend (your latest detected video)
    } = body;

    if (!ENABLE_CHAT_SUGGESTIONS) {
      return NextResponse.json({ suggestions: [] });
    }

    if (!process.env.OPENAI_API_KEY) {
      return NextResponse.json({ suggestions: [] });
    }

    const openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
    });

    /* -------------------- DETECT VIDEO LOCK -------------------- */

    // If frontend sends videoUrl -> strongest signal
    let resolvedVideoUrl = videoUrl;

    // Otherwise detect from conversation messages
    if (!resolvedVideoUrl && Array.isArray(messages) && messages.length) {
      const videoMessage = messages
        .slice()
        .reverse()
        .find((m) => containsVideoLink(m.content))?.content;

      resolvedVideoUrl = videoMessage || null;
    }

    const isVideoMode = !!resolvedVideoUrl;

    // If NO video, we can return suggestions based on chat itself (optional).
    // But your product requirement is mostly video-only relevance.
    if (!isVideoMode) {
      return NextResponse.json({ suggestions: [] });
    }

    /* -------------------- LOAD VIDEO EVIDENCE -------------------- */

    let videoAnalysis = null;
    let transcriptText = "";

    const info = extractVideoInfo(resolvedVideoUrl);

    if (info?.id) {
      // 1) Try DB cache first
      const { data: existing } = await supabase
        .from("video_analysis")
        .select("*")
        .eq("video_id", info.id)
        .single();

      if (existing?.comprehensive_analysis?.length > 50) {
        videoAnalysis = existing;
        transcriptText = existing.transcript || "";
      } else {
        // 2) Transcript fallback only (for suggestions)
        const transcriptResult = await getTranscriptFromInput(resolvedVideoUrl);
        transcriptText = transcriptResult?.transcript || "";
      }
    } else {
      // worst-case transcript only
      const transcriptResult = await getTranscriptFromInput(resolvedVideoUrl);
      transcriptText = transcriptResult?.transcript || "";
    }

    // ✅ If we have no usable evidence -> safest is return empty
    const evidence = buildVideoEvidence(videoAnalysis, transcriptText);
    const evidenceStrength =
      (videoAnalysis?.comprehensive_analysis || "").length +
      (videoAnalysis?.visual_summary || "").length +
      (videoAnalysis?.audio_summary || "").length +
      (transcriptText || "").length;

    if (!evidenceStrength || evidenceStrength < 120) {
      return NextResponse.json({ suggestions: [] });
    }

    /* -------------------- BUILD CONTEXT -------------------- */

    const modeContext =
      mode === "entry"
        ? "User just opened the page. Generate starter questions about the video."
        : mode === "contextual"
        ? "Generate follow-up questions relevant to the video and conversation."
        : "Generate likely next questions about the video.";

    const prompt = `
${SUGGESTION_SYSTEM_PROMPT}

${AI_BEHAVIOR_PRINCIPLES}

Suggestion mode:
${modeContext}

User input:
"${inputText || "(none)"}"

VIDEO EVIDENCE:
${evidence}
`;

    /* -------------------- GENERATE SUGGESTIONS -------------------- */

    const result = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [{ role: "system", content: prompt }],
      response_format: { type: "json_object" },
      temperature: 0.3,
    });

    const content = result.choices?.[0]?.message?.content || "{}";
    let suggestions = safeParseSuggestions(content).slice(0, MAX_SUGGESTIONS);

    /* -------------------- OPTIONAL: VALIDATION PASS -------------------- */
    // This makes it even more "foolproof" if you want strict filtering.
    // (Costs 1 extra mini call, but prevents drift.)
    if (suggestions.length) {
      const validate = await openai.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [
          { role: "system", content: SUGGESTION_VALIDATE_PROMPT },
          {
            role: "user",
            content: `
VIDEO EVIDENCE:
${evidence}

PROPOSED SUGGESTIONS:
${JSON.stringify(suggestions, null, 2)}
`,
          },
        ],
        response_format: { type: "json_object" },
        temperature: 0,
      });

      const validatedContent = validate.choices?.[0]?.message?.content || "{}";
      suggestions = safeParseSuggestions(validatedContent).slice(0, MAX_SUGGESTIONS);
    }

    return NextResponse.json({ suggestions });
  } catch (err) {
    console.error("Suggestions API error:", err);
    return NextResponse.json({ suggestions: [] });
  }
}
