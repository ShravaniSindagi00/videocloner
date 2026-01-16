import { getGeminiModel } from '@/lib/gemini';
import { getTranscriptFromInput } from '@/lib/transcript';
import { NextResponse } from 'next/server';

const INPUT_TYPE = {
  CHAT_ONLY: 'chat_only',
  VIDEO: 'video',
};

const VIDEO_SYSTEM_PROMPT = `
You are a real human who has just watched a video.

Behavior:
- First, understand the video internally.
- Then respond naturally to the user's question.
- Speak conversationally, like a real person.

Rules:
- Never mention transcripts, sources, analysis, or AI.
- Never invent information not shown or said in the video.
- If the user asks something not covered, respond only with:
  "That wasn’t covered in this video."

Conversation style:
- Treat follow-up questions as referring to the same video.
- Answer in context, calmly and clearly.
- Stay concise and human.
`;

const CHAT_SYSTEM_PROMPT = `
You are a helpful, conversational human assistant.

Rules:
- Answer clearly and practically.
- You may give ideas, suggestions, plans, or explanations.
- Stay grounded and reasonable.
- If something is unclear, choose the safest interpretation.
`;

const INTENT_ASSIST_PROMPT = `
You are helping classify intent.

The system already knows a video exists.

Question:
Does the user want ONLY understanding of the video,
or do they want understanding PLUS opinions, suggestions, or actions?

Rules:
- If unsure, choose ONLY understanding.
- If vague or unclear, choose ONLY understanding.
- Do NOT explain.
- Output ONLY valid JSON.

Output format:
{
  "needs_contextual_opinion": true | false
}
`;

function containsVideoLink(text = '') {
  const t = text.toLowerCase();
  return [
    'youtube.com',
    'youtu.be',
    'tiktok.com',
    'instagram.com',
    'reels',
    'linkedin.com',
    '.mp4',
    '.mov',
    '.webm',
  ].some(p => t.includes(p));
}

function safeParseIntent(jsonText) {
  try {
    const parsed = JSON.parse(jsonText);
    if (typeof parsed.needs_contextual_opinion === 'boolean') {
      return parsed;
    }
  } catch (_) {}
  // HARD SAFETY FALLBACK
  return { needs_contextual_opinion: false };
}

async function getIntentAssist(model, userMessage) {
  try {
    const result = await model.generateContent([
      {
        role: 'user',
        parts: [
          {
            text: `${INTENT_ASSIST_PROMPT}

User message:
"""
${userMessage}
"""
`,
          },
        ],
      },
    ]);

    return safeParseIntent(result.response.text());
  } catch {
    // AI failure must NEVER break the app
    return { needs_contextual_opinion: false };
  }
}

export async function POST(req) {
  try {
    const { messages } = await req.json();
    const model = getGeminiModel('gemini-flash-latest');

    const lastUserMessage = messages[messages.length - 1]?.content || '';

    console.log({ lastUserMessage });

    const hasVideo = containsVideoLink(lastUserMessage);
    const inputType = hasVideo ? INPUT_TYPE.VIDEO : INPUT_TYPE.CHAT_ONLY;

    console.log({ inputType });

    let transcriptText = '';
    if (inputType === INPUT_TYPE.VIDEO) {
      const transcriptResult = await getTranscriptFromInput(lastUserMessage);
      console.log({ transcriptResult });
      transcriptText = transcriptResult?.transcript || '';
    }

    if (inputType === INPUT_TYPE.VIDEO) {
      // We don’t actually branch behavior here yet,
      // but this is where future nuance lives safely.
      await getIntentAssist(model, lastUserMessage);
    }

    const systemPrompt =
      inputType === INPUT_TYPE.VIDEO
        ? `${VIDEO_SYSTEM_PROMPT}

Video content:
"""
${transcriptText}
"""
`
        : CHAT_SYSTEM_PROMPT;

    const history = messages.slice(0, -1).map(m => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.content }],
    }));

    const chat = model.startChat({
      history: [
        {
          role: 'user',
          parts: [{ text: systemPrompt }],
        },
        ...history,
      ],
    });

    const result = await chat.sendMessageStream(lastUserMessage);

    const stream = new ReadableStream({
      async start(controller) {
        const encoder = new TextEncoder();
        for await (const chunk of result.stream) {
          const text = chunk.text();
          if (text) controller.enqueue(encoder.encode(text));
        }
        controller.close();
      },
    });

    return new Response(stream, {
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    });
  } catch (err) {
    console.error('Chat API Error:', err);
    return NextResponse.json(
      { error: 'Internal Server Error' },
      { status: 500 }
    );
  }
}
