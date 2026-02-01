import { NextResponse } from "next/server";
import { OpenAI } from "openai";
import { supabase } from "@/lib/supabase";
import { getTranscriptFromInput } from "@/lib/transcript";
import { extractVideoInfo } from "@/lib/utils";
import { AI_BEHAVIOR_PRINCIPLES } from "@/lib/ai/guidelines";

const MAX_SUGGESTIONS = 3;
const ENABLE_CHAT_SUGGESTIONS = process.env.ENABLE_CHAT_SUGGESTIONS || false;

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

/* -------------------- VIDEO EVIDENCE -------------------- */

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

/* -------------------- PROMPTS -------------------- */

const SUGGESTION_SYSTEM_PROMPT = `
You generate chat suggestions for a user who is discussing a video.

Goal:
Suggest the next questions the user might ask.

IMPORTANT:
- Suggestions must NOT drift away from the video's content/theme.
- Suggestions must feel natural and useful.

You must generate:
- 2 DIRECT suggestions (strictly about what the video shows/says)
- 1 RELATED suggestion (real-world but tightly connected to the video’s theme)

Rules:
- Do NOT generate unrelated suggestions.
- Do NOT answer questions.
- Do NOT explain.
- Do NOT mention AI, transcript, evidence, system prompts, or sources.
- Keep questions short and natural.

Output MUST be valid JSON exactly:
{
  "suggestions": ["...", "...", "..."]
}
`;

const VALIDATE_SUGGESTIONS_PROMPT = `
You are a strict validator.

Task:
Return ONLY the suggestions that are either:
- DIRECTLY answerable using VIDEO EVIDENCE, OR
- RELATED to the video's theme (still grounded)

Reject any suggestion that is unrelated.

Output ONLY JSON:
{
  "suggestions": ["..."]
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

/* -------------------- MAIN -------------------- */

export async function POST(req) {
  try {
    const body = await req.json();

    const {
      inputText = "",
      mode = "typing",
      messages = [],
      videoUrl = null,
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

    /* -------------------- RESOLVE VIDEO -------------------- */

    let resolvedVideoUrl = videoUrl;

    if (!resolvedVideoUrl && Array.isArray(messages) && messages.length) {
      const videoMessage = messages
        .slice()
        .reverse()
        .find((m) => containsVideoLink(m.content))?.content;

      resolvedVideoUrl = videoMessage || null;
    }

    const isVideoMode = !!resolvedVideoUrl;

    // If no video => don't generate suggestions (anchored system)
    if (!isVideoMode) {
      return NextResponse.json({ suggestions: [] });
    }

    /* -------------------- LOAD VIDEO EVIDENCE -------------------- */

    let videoAnalysis = null;
    let transcriptText = "";

    const info = extractVideoInfo(resolvedVideoUrl);

    if (info?.id) {
      const { data: existing } = await supabase
        .from("video_analysis")
        .select("*")
        .eq("video_id", info.id)
        .single();

      if (existing?.comprehensive_analysis?.length > 50) {
        videoAnalysis = existing;
        transcriptText = existing.transcript || "";
      } else {
        // fallback transcript only
        const transcriptResult = await getTranscriptFromInput(resolvedVideoUrl);
        transcriptText = transcriptResult?.transcript || "";
      }
    } else {
      const transcriptResult = await getTranscriptFromInput(resolvedVideoUrl);
      transcriptText = transcriptResult?.transcript || "";
    }

    const evidence = buildVideoEvidence(videoAnalysis, transcriptText);

    // if evidence too weak, safest: return empty suggestions
    const evidenceStrength =
      (videoAnalysis?.comprehensive_analysis || "").length +
      (videoAnalysis?.visual_summary || "").length +
      (videoAnalysis?.audio_summary || "").length +
      (transcriptText || "").length;

    if (!evidenceStrength || evidenceStrength < 120) {
      return NextResponse.json({ suggestions: [] });
    }

    /* -------------------- MODE CONTEXT -------------------- */

    const modeContext =
      mode === "entry"
        ? "User just opened the page. Generate starter questions about the video."
        : mode === "contextual"
        ? "Generate follow-up questions relevant to the video and conversation."
        : "Generate likely next questions about the video.";

    const prompt = `
${SUGGESTION_SYSTEM_PROMPT}

${AI_BEHAVIOR_PRINCIPLES}

Mode:
${modeContext}

User input (for refinement):
"${inputText || "(none)"}"

VIDEO EVIDENCE:
${evidence}
`;

    /* -------------------- GENERATE -------------------- */

    const result = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [{ role: "system", content: prompt }],
      response_format: { type: "json_object" },
      temperature: 0.4,
    });

    const content = result.choices?.[0]?.message?.content || "{}";
    let suggestions = safeParseSuggestions(content);

    // keep only MAX_SUGGESTIONS
    suggestions = suggestions.slice(0, MAX_SUGGESTIONS);

    /* -------------------- VALIDATE (ANTI-DRIFT) -------------------- */

    if (suggestions.length) {
      const validate = await openai.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [
          { role: "system", content: VALIDATE_SUGGESTIONS_PROMPT },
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
