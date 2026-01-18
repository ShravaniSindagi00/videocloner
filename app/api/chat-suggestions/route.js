import { NextResponse } from "next/server";
import { getGeminiModel } from "@/lib/gemini";
import { getTranscriptFromInput } from "@/lib/transcript";
import { AI_SAFETY_GUIDELINES } from "@/lib/ai/guidelines";

const MAX_SUGGESTIONS = 3;
const ENABLE_CHAT_SUGGESTIONS = Boolean(process.env.ENABLE_CHAT_SUGGESTIONS) || false;


const SUGGESTION_SYSTEM_PROMPT = `
You are a suggestion-generation assistant.

Rules:
- You do NOT answer questions.
- You do NOT explain anything.
- You do NOT mention AI, system, persona, or context.
- You ONLY generate questions the user might ask next.
- Suggestions must be safe, legal, and family-friendly.
- Output MUST be valid JSON.
- Output MUST be an array of strings.
- Maximum ${MAX_SUGGESTIONS} items.
`;

const DEFAULT_PERSONA = {
  role: "video content creator",
  domains: ["technology"],
  platforms: ["YouTube", "TikTok", "Instagram Reels"],
  interests: ["AI", "software", "gadgets"],
  gaming: {
    frequency: "low",
    titles: ["Hogwarts Legacy", "Valorant", "God of War"],
  },
};

function buildPersonaContext(persona) {
  return `
User persona:
${JSON.stringify(persona, null, 2)}

Use this persona ONLY to decide relevance.
`;
}

function buildModeContext(mode) {
  if (mode === "entry") {
    return `
Suggestion mode: entry

The user has just opened the page.
You MUST generate starter questions.
You MUST return at least one suggestion.
`;
  }

  if (mode === "contextual") {
    return `
Suggestion mode: contextual

Generate relevant follow-up questions.
`;
  }

  return `
Suggestion mode: typing

Generate possible refinements or completions.
`;
}

function buildChatContext(messages = []) {
  if (!messages.length) return "";
  return `
Conversation so far:
${messages.map(m => `${m.role}: ${m.content}`).join("\n")}
`;
}

async function buildVideoContext(videoUrl) {
  if (!videoUrl) return "";

  try {
    const transcriptResult = await getTranscriptFromInput(videoUrl);
    if (!transcriptResult?.transcript) return "";

    return `
A video was shared.
Transcript:
"""
${transcriptResult.transcript.slice(0, 4000)}
"""
`;
  } catch {
    return "";
  }
}

export async function POST(req) {
  try {
    const body = await req.json();

    const {
      inputText = "",
      persona = DEFAULT_PERSONA,
      mode = "typing",
      messages = [],
      videoUrl = null,
    } = body;

    if (!ENABLE_CHAT_SUGGESTIONS) {
      return NextResponse.json({ suggestions: [] });
    }

    const model = getGeminiModel("gemini-flash-latest");
    const videoContext = await buildVideoContext(videoUrl);

    const prompt = `
${SUGGESTION_SYSTEM_PROMPT}

${AI_SAFETY_GUIDELINES}

${buildPersonaContext(persona)}

${buildModeContext(mode)}

${buildChatContext(messages)}

${videoContext}

User input:
"${inputText || "(none)"}"
`;

    const result = await model.generateContent({
      contents: [
        {
          role: "user",
          parts: [{ text: prompt }],
        },
      ],
      generationConfig: {
        responseMimeType: "application/json",
      },
      safetySettings: [
        { category: "HARM_CATEGORY_HARASSMENT", threshold: "BLOCK_ONLY_HIGH" },
        { category: "HARM_CATEGORY_HATE_SPEECH", threshold: "BLOCK_ONLY_HIGH" },
        { category: "HARM_CATEGORY_SEXUALLY_EXPLICIT", threshold: "BLOCK_ONLY_HIGH" },
        { category: "HARM_CATEGORY_DANGEROUS_CONTENT", threshold: "BLOCK_ONLY_HIGH" },
        { category: "HARM_CATEGORY_SELF_HARM", threshold: "BLOCK_ALL" }
      ],
    });

    const suggestions = Array.isArray(result.response)
      ? result.response
      : JSON.parse(result.response.text());

    return NextResponse.json({
      suggestions: suggestions.slice(0, MAX_SUGGESTIONS),
    });
  } catch (err) {
    console.error("Suggestions API error:", err);
    return NextResponse.json({ suggestions: [] });
  }
}
