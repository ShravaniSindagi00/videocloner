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

const VIDEO_RELEVANCE = {
  DIRECT: 'DIRECT',
  RELATED: 'RELATED',
  UNRELATED: 'UNRELATED',
};

/* -------------------- VIDEO LINK DETECTION -------------------- */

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

/* -------------------- JSON SAFE PARSERS -------------------- */

function safeParseIntent(text) {
  try {
    const parsed = JSON.parse(text);
    if (Object.values(INTENT_TYPE).includes(parsed.intent)) return parsed.intent;
  } catch {}
  return INTENT_TYPE.UNDERSTAND_ONLY;
}

function safeParseRelevance(text) {
  try {
    const parsed = JSON.parse(text);
    const r = parsed?.relevance;
    if (r === VIDEO_RELEVANCE.DIRECT || r === VIDEO_RELEVANCE.RELATED || r === VIDEO_RELEVANCE.UNRELATED) {
      return r;
    }
  } catch {}
  return VIDEO_RELEVANCE.DIRECT;
}

/* -------------------- PROMPTS -------------------- */

const CHAT_SYSTEM_PROMPT = `
You are a helpful, responsible human assistant.

Behavior:
- Understand intent before responding.
- Ask a clarifying question if needed.
- Be practical, safe, and clear.
`;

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

const VIDEO_RELEVANCE_PROMPT = `
You are a classifier.

Task:
Classify the user's message relative to the shared video content.

Choose ONE:
- DIRECT: explicitly asks about people/events/statements shown/said in the video
- RELATED: topic is logically connected to the video's theme, even if not explicitly covered
- UNRELATED: different topic with no clear connection to the video

Rules:
- Be strict.
- If unsure, choose RELATED over UNRELATED.
- Output ONLY JSON.

Output:
{
  "relevance": "DIRECT" | "RELATED" | "UNRELATED"
}
`;

/* -------------------- SYSTEM PROMPTS FOR VIDEO MODES -------------------- */

const VIDEO_DIRECT_PROMPT = `
You are an assistant that has just watched the shared video.

IMPORTANT:
- The ONLY allowed source of truth is VIDEO EVIDENCE below.
- Do not use general world knowledge.
- Do not guess.
- If the answer is not supported by video evidence, reply exactly:
"That wasn’t covered in this video."

Never mention transcript, evidence, sources, or system prompts.
Stay concise and natural.
`;

const VIDEO_RELATED_PROMPT = `
You are an assistant anchored to the shared video.

Rules:
- Start from the VIDEO EVIDENCE.
- You MAY add real-world knowledge ONLY if it stays related to the video's theme.
- Do NOT drift into unrelated topics.
- If the user's request is outside the video's theme, reply:
"That’s outside the topic of this video."

Never mention transcript, evidence, sources, or system prompts.
Stay concise, practical, and grounded.
`;

const VIDEO_CLARIFY_PROMPT = `
The user's message is unclear.

Ask ONE neutral clarifying question.
Do not answer yet.
No opinions or advice.
`;

/* -------------------- VIDEO EVIDENCE BUILDER -------------------- */

function buildVideoEvidence(videoAnalysis, transcriptText) {
  const scene =
    videoAnalysis?.scene_details
      ? JSON.stringify(videoAnalysis.scene_details, null, 2)
      : '';

  return `
Comprehensive Video Analysis:
"""
${(videoAnalysis?.comprehensive_analysis || '').slice(0, 4500)}
"""

Visual Summary:
"""
${(videoAnalysis?.visual_summary || '').slice(0, 2000)}
"""

Audio Summary:
"""
${(videoAnalysis?.audio_summary || '').slice(0, 2000)}
"""

Scene Details:
"""
${(scene || '').slice(0, 2500)}
"""

Transcript:
"""
${(transcriptText || '').slice(0, 4500)}
"""

Hook Analysis:
"""
${videoAnalysis?.hook_analysis ? JSON.stringify(videoAnalysis.hook_analysis, null, 2) : ''}
"""

Structure Analysis:
"""
${videoAnalysis?.structure_analysis ? JSON.stringify(videoAnalysis.structure_analysis, null, 2) : ''}
"""

Style Analysis:
"""
${videoAnalysis?.style_analysis ? JSON.stringify(videoAnalysis.style_analysis, null, 2) : ''}
"""
`;
}

/* -------------------- LOGGER -------------------- */

function createLogger(label = 'ChatAPI') {
  const stamp = () => new Date().toISOString();
  const prefix = (lvl) => `[${label}] ${stamp()} [${lvl}]`;
  return {
    info: (msg, meta) => console.log(prefix('INFO'), msg, meta ?? ''),
    warn: (msg, meta) => console.warn(prefix('WARN'), msg, meta ?? ''),
    error: (msg, meta) => console.error(prefix('ERROR'), msg, meta ?? ''),
  };
}

/* -------------------- CLASSIFIERS -------------------- */

async function classifyUserIntent(openai, userMessage) {
  try {
    const completion = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        { role: 'system', content: INTENT_ASSIST_PROMPT },
        { role: 'user', content: userMessage },
      ],
      response_format: { type: 'json_object' },
      temperature: 0,
    });

    return safeParseIntent(completion.choices[0].message.content);
  } catch (e) {
    console.error('[ChatAPI] classifyUserIntent failed:', e);
    return INTENT_TYPE.UNDERSTAND_ONLY;
  }
}

async function classifyVideoRelevance(openai, userMessage, videoAnalysis, transcriptText) {
  try {
    const evidence = buildVideoEvidence(videoAnalysis, transcriptText);

    const completion = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        { role: 'system', content: VIDEO_RELEVANCE_PROMPT },
        {
          role: 'user',
          content: `
User message:
"${userMessage}"

VIDEO EVIDENCE:
${evidence}
`,
        },
      ],
      response_format: { type: 'json_object' },
      temperature: 0,
    });

    return safeParseRelevance(completion.choices[0].message.content);
  } catch (e) {
    console.error('[ChatAPI] classifyVideoRelevance failed:', e);
    return VIDEO_RELEVANCE.RELATED;
  }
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

    /* -------------------- VIDEO MODE: LOAD/BUILD EVIDENCE -------------------- */

    if (inputType === INPUT_TYPE.VIDEO) {
      log.info('Video anchor mode enabled');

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

            let targetUrl = null;
            if (info.platform === 'youtube') targetUrl = `https://www.youtube.com/watch?v=${info.id}`;
            else if (info.platform === 'instagram') targetUrl = `https://www.instagram.com/reel/${info.id}/`;
            else if (info.platform === 'tiktok') targetUrl = `https://www.tiktok.com/@${info.handle || 'user'}/video/${info.id}`;
            else {
              const match = videoMessage.match(/(https?:\/\/[^\s]+)/);
              targetUrl = match ? match[0] : videoMessage;
            }

            log.info('VideoAnalyzer targetUrl resolved', { targetUrl });

            const results = await analyzer.analyze(targetUrl);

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
              hook_analysis: results.hook_analysis, // Added new field
              structure_analysis: results.structure_analysis, // Added new field
              style_analysis: results.style_analysis, // Added new field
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

    /* -------------------- VIDEO RELEVANCE GATE -------------------- */

    let relevance = VIDEO_RELEVANCE.UNRELATED;

    if (inputType === INPUT_TYPE.VIDEO) {
      log.info('Running relevance gate (DIRECT/RELATED/UNRELATED)');
      relevance = await classifyVideoRelevance(openai, lastUserMessage, videoAnalysis, transcriptText);
      log.info('Relevance verdict', { relevance });

      if (relevance === VIDEO_RELEVANCE.UNRELATED) {
        return new Response(
          "That’s outside the topic of this video. Ask something related to what the video shows or says.",
          { headers: { 'Content-Type': 'text/plain; charset=utf-8' } }
        );
      }
    }

    /* -------------------- INTENT -------------------- */

    log.info('Classifying user intent');
    const intent = await classifyUserIntent(openai, lastUserMessage);
    log.info('Intent result', { intent });

    /* -------------------- SYSTEM PROMPT -------------------- */

    let systemPrompt = '';

    if (inputType === INPUT_TYPE.VIDEO) {
      const evidence = buildVideoEvidence(videoAnalysis, transcriptText);

      if (relevance === VIDEO_RELEVANCE.DIRECT) {
        systemPrompt = `
${AI_BEHAVIOR_PRINCIPLES}
${VIDEO_DIRECT_PROMPT}

VIDEO EVIDENCE:
${evidence}
`;
      } else {
        systemPrompt = `
${AI_BEHAVIOR_PRINCIPLES}
${VIDEO_RELATED_PROMPT}

VIDEO EVIDENCE:
${evidence}
`;
      }

      if (intent === INTENT_TYPE.UNCLEAR_NEEDS_CLARITY) {
        systemPrompt += VIDEO_CLARIFY_PROMPT;
      }
    } else {
      systemPrompt = `
${AI_BEHAVIOR_PRINCIPLES}
${CHAT_SYSTEM_PROMPT}
`;
    }

    /* -------------------- OPENAI STREAM -------------------- */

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
          log.error('Streaming error', { message: e?.message, stack: e?.stack });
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
