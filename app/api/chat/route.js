import { AI_BEHAVIOR_PRINCIPLES } from '@/lib/ai/guidelines';
import { OpenAI } from 'openai';
import { getTranscriptFromInput } from '@/lib/transcript';
import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import { VideoAnalyzer } from '@/lib/ai/VideoAnalyzer';
import { extractVideoInfo } from '@/lib/utils';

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
The content of the video has been provided to you below (Visual Summary, Transcript, etc.).
USE THIS CONTENT to answer. Do NOT say you cannot access the link.

Behavior:
- Understand the video internally using the provided analysis.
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
  const t = (text || '').toLowerCase();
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

/* -------------------- SIMPLE LOGGER -------------------- */

function createLogger(label = 'ChatAPI') {
  const stamp = () => new Date().toISOString();
  const prefix = (lvl) => `[${label}] ${stamp()} [${lvl}]`;

  return {
    info: (msg, meta) =>
      console.log(prefix('INFO'), msg, meta ?? ''),
    warn: (msg, meta) =>
      console.warn(prefix('WARN'), msg, meta ?? ''),
    error: (msg, meta) =>
      console.error(prefix('ERROR'), msg, meta ?? ''),
  };
}

/* -------------------- MAIN HANDLER -------------------- */

export async function POST(req) {
  const log = createLogger('ChatAPI');

  try {
    log.info('POST /api/chat');

    const body = await req.json();
    const { messages } = body || {};

    if (!Array.isArray(messages) || messages.length === 0) {
      log.warn('Missing messages in request body');
      return NextResponse.json({ error: 'Missing messages' }, { status: 400 });
    }

    log.info('Messages received', { count: messages.length });

    // Initialize OpenAI
    if (!process.env.OPENAI_API_KEY) {
      log.error('Missing OPENAI_API_KEY env var');
      return NextResponse.json(
        { error: 'Server misconfigured: missing OPENAI_API_KEY' },
        { status: 500 }
      );
    }

    const openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
    });

    const lastUserMessage = messages[messages.length - 1]?.content || '';
    log.info('Last user message', {
      length: lastUserMessage.length,
      preview: lastUserMessage.slice(0, 140),
    });

    // Detect latest video message in conversation
    const videoMessage = messages
      .slice()
      .reverse()
      .find(m => containsVideoLink(m.content))?.content;

    const hasVideo = !!videoMessage;
    const inputType = hasVideo ? INPUT_TYPE.VIDEO : INPUT_TYPE.CHAT_ONLY;

    log.info('Detected input type', { inputType, hasVideo });

    let videoAnalysis = null;
    let transcriptText = '';

    if (inputType === INPUT_TYPE.VIDEO) {
      log.info('Video mode enabled');

      const info = extractVideoInfo(videoMessage);
      log.info('extractVideoInfo result', info);

      if (info?.id) {
        // 1) Check DB cache
        log.info('Checking Supabase cache for video_analysis', { video_id: info.id });

        const { data: existing, error: selectError } = await supabase
          .from('video_analysis')
          .select('*')
          .eq('video_id', info.id)
          .single();

        if (selectError) {
          log.warn('Supabase SELECT error (cache miss or other)', {
            message: selectError.message,
            code: selectError.code,
          });
        }

        if (existing?.comprehensive_analysis?.length > 50) {
          log.info('Cache HIT: using existing video analysis', {
            video_id: info.id,
            platform: existing.platform,
          });

          videoAnalysis = existing;
          transcriptText = existing.transcript || '';
        } else {
          log.info('Cache MISS: running VideoAnalyzer', {
            video_id: info.id,
            platform: info.platform,
          });

          try {
            const analyzer = new VideoAnalyzer((m) => log.info('[VideoAnalyzer]', m));

            // analyzer takes URL
            let targetUrl = info.id.startsWith('http') ? info.id : null;

            if (!targetUrl) {
              if (info.platform === 'youtube') {
                targetUrl = `https://www.youtube.com/watch?v=${info.id}`;
              } else if (info.platform === 'instagram') {
                targetUrl = `https://www.instagram.com/reel/${info.id}/`;
              } else if (info.platform === 'tiktok') {
                targetUrl = `https://www.tiktok.com/@${info.handle || 'user'}/video/${info.id}`;
              } else {
                const match = videoMessage.match(/(https?:\/\/[^\s]+)/);
                targetUrl = match ? match[0] : videoMessage;
              }
            }

            log.info('VideoAnalyzer targetUrl resolved', { targetUrl });

            const results = await analyzer.analyze(targetUrl);

            log.info('VideoAnalyzer completed', {
              hasVisualSummary: !!results?.visual_summary,
              hasTranscript: !!results?.transcript,
              hasAudioSummary: !!results?.audio_summary,
              hasComprehensive: !!results?.comprehensive_analysis,
            });

            // Save to DB
            log.info('Saving analysis to Supabase');
            const { error: insertError } = await supabase.from('video_analysis').insert({
              video_id: info.id,
              platform: info.platform,
              video_url: videoMessage,
              visual_summary: results.visual_summary,
              transcript: results.transcript,
              audio_summary: results.audio_summary,
              comprehensive_analysis: results.comprehensive_analysis,
              scene_details: results.scene_details,
            });

            if (insertError) {
              log.warn('Supabase INSERT error', {
                message: insertError.message,
                code: insertError.code,
              });
            } else {
              log.info('Supabase INSERT success', { video_id: info.id });
            }

            videoAnalysis = results;
            transcriptText = results.transcript || '';
          } catch (e) {
            log.error('Inline analysis CRITICAL_FAILURE', {
              message: e?.message,
              stack: e?.stack,
            });

            log.warn('Falling back to basic transcript extraction');
            const transcriptResult = await getTranscriptFromInput(videoMessage);

            transcriptText = transcriptResult?.transcript || '';
          }
        }
      } else {
        log.warn('extractVideoInfo returned no id; will fallback to transcript only');
        const transcriptResult = await getTranscriptFromInput(videoMessage);
        transcriptText = transcriptResult?.transcript || '';
      }
    }

    // Classify intent
    log.info('Classifying user intent');
    const intent = await classifyUserIntent(openai, lastUserMessage);
    log.info('Intent result', { intent });

    // Build system prompt
    let systemPrompt = '';

    if (inputType === INPUT_TYPE.VIDEO) {
      systemPrompt = `
${AI_BEHAVIOR_PRINCIPLES}
${VIDEO_BASE_PROMPT}

Video Analysis:
"""
${videoAnalysis?.comprehensive_analysis || 'Analysis not available.'}
"""

Visual Summary:
"""
${videoAnalysis?.visual_summary || 'No visual summary.'}
"""

Audio Summary:
"""
${videoAnalysis?.audio_summary || 'No audio summary.'}
"""

Transcript:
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
${AI_BEHAVIOR_PRINCIPLES}
${CHAT_SYSTEM_PROMPT}
`;
    }

    log.info('Constructing OpenAI message payload');
    const openAIMessages = [{ role: 'system', content: systemPrompt }, ...messages];

    log.info('Starting OpenAI streaming completion');
    const response = await openai.chat.completions.create({
      model: 'gpt-4o',
      messages: openAIMessages,
      stream: true,
    });

    const stream = new ReadableStream({
      async start(controller) {
        const encoder = new TextEncoder();

        try {
          for await (const chunk of response) {
            const text = chunk.choices[0]?.delta?.content || '';
            if (text) controller.enqueue(encoder.encode(text));
          }
          controller.close();
          log.info('OpenAI streaming completed normally');
        } catch (e) {
          log.error('Streaming error', {
            message: e?.message,
            stack: e?.stack,
          });
          controller.close();
        }
      },
    });

    return new Response(stream, {
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    });
  } catch (err) {
    console.error('[ChatAPI] Fatal error:', err);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

/* -------------------- INTENT CLASSIFIER HELPER -------------------- */

async function classifyUserIntent(openai, userMessage) {
  try {
    const completion = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        { role: 'system', content: INTENT_ASSIST_PROMPT },
        { role: 'user', content: userMessage },
      ],
      response_format: { type: 'json_object' },
    });

    return safeParseIntent(completion.choices[0].message.content);
  } catch (e) {
    console.error('[ChatAPI] classifyUserIntent failed, defaulting to UNDERSTAND_ONLY:', e);
    return INTENT_TYPE.UNDERSTAND_ONLY;
  }
}
