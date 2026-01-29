import { NextResponse } from "next/server";
import { OpenAI } from "openai";
import { getTranscriptFromInput } from "@/lib/transcript";
import { AI_BEHAVIOR_PRINCIPLES } from "@/lib/ai/guidelines";

const MAX_SUGGESTIONS = 3;
const ENABLE_CHAT_SUGGESTIONS = process.env.ENABLE_CHAT_SUGGESTIONS || false;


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

    const openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY
    });
    const videoContext = await buildVideoContext(videoUrl);

    const prompt = `
${SUGGESTION_SYSTEM_PROMPT}

${AI_BEHAVIOR_PRINCIPLES}

${buildPersonaContext(persona)}

${buildModeContext(mode)}

${buildChatContext(messages)}

${videoContext}

User input:
"${inputText || "(none)"}"
`;

    const result = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        { role: "system", content: "You are a helpful assistant that generates suggestions." },
        { role: "user", content: prompt }
      ],
      response_format: { type: "json_object" }
    });

    const content = result.choices[0].message.content;
    const json = JSON.parse(content);
    
    let suggestions = [];
    if (Array.isArray(json)) {
      suggestions = json;
    } else if (json.suggestions && Array.isArray(json.suggestions)) {
      suggestions = json.suggestions;
    } else {
      suggestions = Object.values(json).flat();
    }

    return NextResponse.json({
      suggestions: suggestions.slice(0, MAX_SUGGESTIONS),
    });
  } catch (err) {
    console.error("Suggestions API error:", err);
    return NextResponse.json({ suggestions: [] });
  }
}
