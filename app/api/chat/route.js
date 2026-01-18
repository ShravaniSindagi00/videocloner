import { AI_SAFETY_GUIDELINES } from '@/lib/ai/guidelines';
import { getGeminiModel } from '@/lib/gemini';
import { getTranscriptFromInput } from '@/lib/transcript';
import { NextResponse } from 'next/server';

const INPUT_TYPE = {
  CHAT_ONLY: 'chat_only',
  VIDEO: 'video',
};

const INTENT_TYPE = {
  UNDERSTAND_ONLY: 'UNDERSTAND_ONLY',
  OPINION_ALLOWED: 'OPINION_ALLOWED',
  ACTION_SEEKING: 'ACTION_SEEKING',
  UNCLEAR_NEEDS_CLARITY: 'UNCLEAR_NEEDS_CLARITY',
};

/* -------------------- VIDEO PROMPTS -------------------- */

const VIDEO_BASE_PROMPT = `
You are a real human who has just watched a video.

Behavior:
- Understand the video internally.
- Answer naturally and conversationally.

Rules:
- Never mention transcripts, sources, analysis, or AI.
- Never invent information not shown or said.
- If not covered, say: "That wasn’t covered in this video."

Conversation:
- Follow-up questions refer to the same video.
- Stay concise and grounded.
`;

const VIDEO_OPINION_PROMPT = `
You may share interpretation or perspective
that logically follows from the video.

Rules:
- Opinions must be clearly derived from the video.
- No speculation beyond the video.
- Stay safe and family-friendly.
`;

const VIDEO_ACTION_PROMPT = `
You may suggest safe, legal, high-level next steps
based strictly on what the video shows or says.

Rules:
- No harmful, illegal, or risky advice.
- If actions are unsupported, say so clearly.
`;

const VIDEO_CLARIFY_PROMPT = `
The user's intent is unclear.

Ask ONE neutral clarifying question.
Do not answer yet.
No opinions or advice.
`;

/* -------------------- CHAT PROMPT -------------------- */

const CHAT_SYSTEM_PROMPT = `
You are a helpful, responsible human assistant.

Behavior:
- Understand intent before responding.
- Ask a clarifying question if needed.
- Be practical, safe, and clear.
`;

/* -------------------- INTENT CLASSIFIER -------------------- */

const INTENT_ASSIST_PROMPT = `
Classify the user's intent.

Choose ONE:
- UNDERSTAND_ONLY
- OPINION_ALLOWED
- ACTION_SEEKING
- UNCLEAR_NEEDS_CLARITY

Rules:
- If unsure, choose UNDERSTAND_ONLY.
- If unsafe without clarification, choose UNCLEAR_NEEDS_CLARITY.
- Do NOT explain.
- Output ONLY JSON.

Output:
{
  "intent": "UNDERSTAND_ONLY" | "OPINION_ALLOWED" | "ACTION_SEEKING" | "UNCLEAR_NEEDS_CLARITY"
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

function safeParseIntent(text) {
  try {
    const parsed = JSON.parse(text);
    if (Object.values(INTENT_TYPE).includes(parsed.intent)) {
      return parsed.intent;
    }
  } catch {}
  return INTENT_TYPE.UNDERSTAND_ONLY;
}

async function getIntent(model, userMessage) {
  try {
    const result = await model.generateContent({
      contents: [
        {
          role: 'user',
          parts: [
            {
              text: `${INTENT_ASSIST_PROMPT}\n\nUser message:\n"""${userMessage}"""`,
            },
          ],
        },
      ],
      safetySettings: [
        { category: 'HARM_CATEGORY_HARASSMENT', threshold: 'BLOCK_ONLY_HIGH' },
        { category: 'HARM_CATEGORY_HATE_SPEECH', threshold: 'BLOCK_ONLY_HIGH' },
        {
          category: 'HARM_CATEGORY_SEXUALLY_EXPLICIT',
          threshold: 'BLOCK_ONLY_HIGH',
        },
        {
          category: 'HARM_CATEGORY_DANGEROUS_CONTENT',
          threshold: 'BLOCK_ONLY_HIGH',
        },
        { category: 'HARM_CATEGORY_SELF_HARM', threshold: 'BLOCK_ALL' },
      ],
    });

    return safeParseIntent(result.response.text());
  } catch {
    return INTENT_TYPE.UNDERSTAND_ONLY;
  }
}

/* -------------------- MAIN HANDLER -------------------- */

export async function POST(req) {
  try {
    const { messages } = await req.json();
    const model = getGeminiModel('gemini-flash-latest');

    const lastUserMessage = messages[messages.length - 1]?.content || '';
    const hasVideo = containsVideoLink(lastUserMessage);
    const inputType = hasVideo ? INPUT_TYPE.VIDEO : INPUT_TYPE.CHAT_ONLY;

    let transcriptText = '';
    if (inputType === INPUT_TYPE.VIDEO) {
      const transcriptResult = await getTranscriptFromInput(lastUserMessage);
      transcriptText = transcriptResult?.transcript || '';
    }
    console.log({messages, lastUserMessage, hasVideo})
    console.log({transcriptText})

    const intent = await getIntent(model, lastUserMessage);

    let systemPrompt = '';

    if (inputType === INPUT_TYPE.VIDEO) {
      systemPrompt = `
${AI_SAFETY_GUIDELINES}
${VIDEO_BASE_PROMPT}

Video content:
"""
${transcriptText}
"""
`;

      if (intent === INTENT_TYPE.OPINION_ALLOWED) {
        systemPrompt += VIDEO_OPINION_PROMPT;
      } else if (intent === INTENT_TYPE.ACTION_SEEKING) {
        systemPrompt += VIDEO_ACTION_PROMPT;
      } else if (intent === INTENT_TYPE.UNCLEAR_NEEDS_CLARITY) {
        systemPrompt += VIDEO_CLARIFY_PROMPT;
      }
    } else {
      systemPrompt = `
${AI_SAFETY_GUIDELINES}
${CHAT_SYSTEM_PROMPT}
`;
    }

    const history = messages.slice(0, -1).map(m => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.content }],
    }));

    const chat = model.startChat({
      history: [{ role: 'user', parts: [{ text: systemPrompt }] }, ...history],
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
