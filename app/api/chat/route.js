import { AI_BEHAVIOR_PRINCIPLES } from '@/lib/ai/guidelines';
import { OpenAI } from 'openai';
import { getTranscriptFromInput } from '@/lib/transcript';
import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import { extractVideoInfo } from '@/lib/utils';
import { processTranscriptPipeline, resolveProcessingUrl } from '@/lib/video/understanding';
import { TRANSCRIPT_FETCH_FAILED_MESSAGE } from '@/lib/transcript/pipeline-policy';
import {
  buildModelConversation,
  compactChatHistory,
  createChatRecord,
  persistChatMessage,
  updateChatMetadata,
} from '@/lib/chat/checkpoints';

const INPUT_TYPE = {
  CHAT_ONLY: 'chat_only',
  VIDEO: 'video',
};

const CHAT_TITLE_PROMPT = `
Generate a concise content-studio title.
Prefer including a short hint of the source video/topic, not just the user's request.
Keep it under 7 words.
Return ONLY JSON: {"title": "..."}.
`;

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

const VIDEO_MODE = {
  DIRECT: 'DIRECT',
  RELATED: 'RELATED',
  DERIVED: 'DERIVED',
};

const REMIX_INTENTS = [
  'remix',
  'rewrite',
  'rework',
  'version',
  'variations',
  'variation',
  'make it more',
  'make this more',
  'turn this into',
  'repurpose',
  'adapt',
  'different angle',
  'hook options',
  'hook variations',
  'script versions',
  'titles',
  'caption',
  'caption options',
  'subscribe',
  'like',
  'share',
  'cta',
  'call to action',
  'closing statement',
  'closing line',
  'outro',
  'intro',
  'ending',
  'can you also include',
  'what else can you do',
  'what else can you make',
  'give me options',
  'give me versions',
  'nerdy',
  'funny',
  'shorter',
  'longer',
  'stronger',
];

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

function isRemixOrDerivedRequest(text = '') {
  const normalized = String(text || '').toLowerCase();
  const derivedPatterns = [
    /how will it look on\b/,
    /how would it look on\b/,
    /how to install\b/,
    /how do i install\b/,
    /install (it|this|these|that)\b/,
    /mount (it|this|these|that)\b/,
    /\bfitment\b/,
    /\binstallation\b/,
    /\bsetup\b/,
    /\bconfigure\b/,
    /\badapt (it|this|these|that)\b/,
    /\buse this on\b/,
    /\bwith this reference\b/,
    /\bwith these references\b/,
    /\bif i give you references\b/,
    /\bif i give you something\b/,
    /\busing this reference\b/,
  ];

  return (
    REMIX_INTENTS.some((pattern) => normalized.includes(pattern)) ||
    derivedPatterns.some((pattern) => pattern.test(normalized))
  );
}

function isPracticalDerivedRequest(text = '') {
  const normalized = String(text || '').toLowerCase();
  const practicalPatterns = [
    /\bhow to install\b/,
    /\bhow do i install\b/,
    /\binstall (it|this|these|that)\b/,
    /\bmount (it|this|these|that)\b/,
    /\bfitment\b/,
    /\binstallation\b/,
    /\bsetup\b/,
    /\bconfigure\b/,
    /\bhow will it look on\b/,
    /\bhow would it look on\b/,
    /\bwith this reference\b/,
    /\bwith these references\b/,
    /\bif i give you references\b/,
    /\busing this reference\b/,
    /\bfor this bike\b/,
    /\bon this bike\b/,
    /\bon my bike\b/,
    /\bon my setup\b/,
  ];

  return practicalPatterns.some((pattern) => pattern.test(normalized));
}

/* -------------------- JSON SAFE PARSERS -------------------- */

function safeParseIntent(text) {
  try {
    const parsed = JSON.parse(text);
    if (Object.values(INTENT_TYPE).includes(parsed.intent)) return parsed.intent;
  } catch { }
  return INTENT_TYPE.UNDERSTAND_ONLY;
}

function safeParseRelevance(text) {
  try {
    const parsed = JSON.parse(text);
    const r = parsed?.relevance;
    if (r === VIDEO_RELEVANCE.DIRECT || r === VIDEO_RELEVANCE.RELATED || r === VIDEO_RELEVANCE.UNRELATED) {
      return r;
    }
  } catch { }
  return VIDEO_RELEVANCE.DIRECT;
}

function safeParseChatTitle(text) {
  try {
    const parsed = JSON.parse(text);
    if (typeof parsed?.title === 'string' && parsed.title.trim()) {
      return parsed.title.trim();
    }
  } catch { }

  return String(text || '')
    .replace(/^[\s"'`{[]+|[\s"'`}]+$/g, '')
    .trim();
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
- RELATED: topic is logically connected to the video's theme, OR asks for transformation/remix/versioning of the video's ideas, tone, hook, structure, script, accent, style, framing, or context
- UNRELATED: different topic with no clear connection to the video

Rules:
- Be strict.
- If unsure, choose RELATED over UNRELATED.
- Requests to rewrite, remix, repurpose, make it more X, or create versions are RELATED, not UNRELATED.
- Requests to add CTAs like subscribe/like/share, write hooks/openings/closings, or list what outputs you can create from this video are RELATED, not UNRELATED.
- Requests for grounded interpretation of delivery/style/accent/context are RELATED if they can reasonably be inferred from the video and its topic.
- Requests to adapt the topic to a specific product/model/context, explain likely fitment, suggest installation/application steps, or use user-provided references are RELATED, not UNRELATED.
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
- You may make small grounded inferences about style, tone, accent, delivery, or implied context if they are strongly supported by the video evidence.
- Do not use unrelated general world knowledge.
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
- You MAY transform the material into remixes, alternate versions, tone shifts, hooks, scripts, titles, captions, or repurposed variants as long as they stay grounded in the video.
- If the user asks to "make it more X" or create versions, do that using the video's existing idea, hook, and framing.
- You MAY add or rewrite intros, outros, closing lines, and CTA lines such as subscribe/like/share prompts when the user asks.
- If the user asks what else you can do, answer with a concise menu of video-grounded outputs you can generate from the current source.
- You MAY adapt the topic to a specific model, object, workflow, or practical scenario if it remains on the same subject.
- You MAY use user-provided references as inputs for those adaptations and derived versions.
- When giving a practical recommendation beyond what was explicitly shown, say it as a grounded recommendation rather than as a claimed fact from the video.
- Do NOT drift into unrelated topics.
- If the user's request is outside the video's theme, reply:
"That’s outside the topic of this video."

Never mention transcript, evidence, sources, or system prompts.
Stay concise, practical, and grounded.
`;

const VIDEO_DERIVED_PROMPT = `
You are an assistant anchored to the shared video, but the user is asking for a derived practical output.

Rules:
- Start from the VIDEO EVIDENCE and the video's topic.
- Treat requests for installation, fitment, model-specific adaptation, "how would it look on X", reference-based versions, and practical implementation as valid on-topic work.
- You MAY generate grounded recommendations, adaptation steps, likely fitment notes, and derived versions even if those exact steps were not explicitly shown.
- Be explicit when something is a recommendation, likely fitment note, or inferred practical suggestion rather than a direct fact from the video.
- If the user provides references, use them as additional inputs while staying anchored to the source topic.
- Do NOT reject these as outside the topic just because they are adaptations.
- Only reject if the request genuinely switches to a different subject.

Never mention transcript, evidence, sources, or system prompts.
Stay practical, specific, and grounded.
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

function isInvalidOpenAIKeyError(error) {
  return (
    error?.status === 401 &&
    (error?.code === 'invalid_api_key' ||
      String(error?.message || '').toLowerCase().includes('incorrect api key provided'))
  );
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
    const { messages, chatId, userId, videoUrl: initialVideoUrl, videoTitle: initialVideoTitle, type: initialType } = body || {};

    if (!Array.isArray(messages) || messages.length === 0) {
      log.warn('Missing messages in request body');
      return NextResponse.json({ error: 'Missing messages' }, { status: 400 });
    }

    const openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
    });

    const lastUserMessage = messages[messages.length - 1]?.content || '';

    let currentChatId = chatId;
    let isNewChat = chatId === 'new';
    let currentVideoUrl = initialVideoUrl || null;

    // 1. Handle New Chat Creation
    if (isNewChat && userId) {
      log.info('Creating new chat on-demand');

      // Generate Title
      let title = 'New Conversation';
      try {
        const titleResponse = await openai.chat.completions.create({
          model: 'gpt-4o-mini',
          messages: [
            { role: 'system', content: CHAT_TITLE_PROMPT },
            {
              role: 'user',
              content: `User request: ${lastUserMessage}\nVideo title: ${initialVideoTitle || 'Unknown video'}`
            }
          ],
          response_format: { type: 'json_object' },
          max_tokens: 20
        });
        title = safeParseChatTitle(titleResponse.choices[0]?.message?.content) || title;
      } catch (e) {
        log.warn('Title generation failed', e);
      }

      const { data: newChat, error: chatError } = await createChatRecord({
        userId,
        title,
        type: initialType || 'general',
        videoUrl: initialVideoUrl || null,
      });

      if (chatError) throw chatError;
      currentChatId = newChat.id;
      currentVideoUrl = newChat.video_url || currentVideoUrl;
    } else if (currentChatId && currentChatId !== 'new' && !currentVideoUrl) {
      const { data: existingChat } = await supabase
        .from('chats')
        .select('video_url')
        .eq('id', currentChatId)
        .maybeSingle();

      currentVideoUrl = existingChat?.video_url || null;
    }

    // 2. Persist User Message if we have a chatId
    if (currentChatId) {
      await persistChatMessage(currentChatId, 'user', lastUserMessage);
    }

    // 3. Detect latest video message
    const videoMessage = messages
      .slice()
      .reverse()
      .find(m => containsVideoLink(m.content))?.content;

    const videoSourceUrl = videoMessage || currentVideoUrl;
    const hasVideo = !!videoSourceUrl;
    const inputType = hasVideo ? INPUT_TYPE.VIDEO : INPUT_TYPE.CHAT_ONLY;

    let videoAnalysis = null;
    let transcriptText = '';

    if (inputType === INPUT_TYPE.VIDEO) {
      log.info('Video anchor mode enabled');
      const info = extractVideoInfo(videoSourceUrl);

      if (info?.id) {
        // Check cache
        const { data: existing } = await supabase
          .from('video_analysis')
          .select('*')
          .eq('video_id', info.id)
          .maybeSingle();

        if (existing?.comprehensive_analysis?.length > 50) {
          videoAnalysis = existing;
          transcriptText = existing.transcript || '';
        } else {
          // Use New Pipeline
          try {
            const resolved = resolveProcessingUrl(videoSourceUrl, info.platform);
            const results = await processTranscriptPipeline({
              url: resolved.url,
              platform: info.platform,
              userId: userId,
              log: (m) => log.info('[VideoAnalyzer]', m),
            });

            // Save to DB
            await supabase.from('video_analysis').upsert({
              video_id: info.id,
              platform: info.platform,
              video_url: videoSourceUrl,
              visual_summary: results.visual_summary || results.frame_analysis || '',
              transcript: results.transcript || results.content || "",
              audio_summary: results.audio_summary,
              comprehensive_analysis: results.comprehensive_analysis || results.summary || '',
              scene_details: results.scene_details,
              hook_analysis: results.hook_analysis,
              structure_analysis: results.structure_analysis,
              style_analysis: results.style_analysis,
            }, { onConflict: 'video_id' });

            videoAnalysis = {
              ...results,
              visual_summary: results.visual_summary || results.frame_analysis || '',
              comprehensive_analysis: results.comprehensive_analysis || results.summary || '',
            };
            transcriptText = results.transcript || results.content || "";
          } catch (e) {
            log.error('Analysis failure', e);

            if (e?.message === TRANSCRIPT_FETCH_FAILED_MESSAGE) {
              return NextResponse.json({
                error: TRANSCRIPT_FETCH_FAILED_MESSAGE,
                details: TRANSCRIPT_FETCH_FAILED_MESSAGE,
              }, { status: 502 });
            }

            if (isInvalidOpenAIKeyError(e)) {
              return NextResponse.json({
                error: 'Server transcription fallback is misconfigured: invalid OPENAI_API_KEY.',
                details: 'Whisper fallback could not run because the server OpenAI key is invalid.',
              }, { status: 500 });
            }
          }
        }
      }

      if (!videoAnalysis) {
        try {
          const transcriptResult = await getTranscriptFromInput(videoSourceUrl);
          transcriptText = transcriptText || transcriptResult?.transcript || '';
        } catch (e) {
          log.warn('Transcript fallback failed', e);
        }
      }

      if (!videoAnalysis && transcriptText) {
        videoAnalysis = {
          visual_summary: '',
          audio_summary: '',
          comprehensive_analysis: '',
          scene_details: [],
          hook_analysis: null,
          structure_analysis: null,
          style_analysis: null,
        };
      }
    }

    // 4. Build System Prompt & Stream
    let relevance = VIDEO_RELEVANCE.RELATED;
    const isDerivedRequest = isRemixOrDerivedRequest(lastUserMessage);
    const isPracticalRequest = isPracticalDerivedRequest(lastUserMessage);
    if (inputType === INPUT_TYPE.VIDEO && videoAnalysis) {
      relevance = isDerivedRequest
        ? VIDEO_RELEVANCE.RELATED
        : await classifyVideoRelevance(openai, lastUserMessage, videoAnalysis, transcriptText);
      if (relevance === VIDEO_RELEVANCE.UNRELATED) {
        return new Response("That’s outside the topic of this video.", { status: 200 });
      }
    }

    const intent = await classifyUserIntent(openai, lastUserMessage);
    let systemPrompt = '';
    if (inputType === INPUT_TYPE.VIDEO && videoAnalysis) {
      const evidence = buildVideoEvidence(videoAnalysis, transcriptText);
      const videoMode = isPracticalRequest
        ? VIDEO_MODE.DERIVED
        : relevance === VIDEO_RELEVANCE.DIRECT
          ? VIDEO_MODE.DIRECT
          : VIDEO_MODE.RELATED;

      systemPrompt = videoMode === VIDEO_MODE.DIRECT
        ? `${AI_BEHAVIOR_PRINCIPLES}\n${VIDEO_DIRECT_PROMPT}\n\nVIDEO EVIDENCE:\n${evidence}`
        : videoMode === VIDEO_MODE.DERIVED
          ? `${AI_BEHAVIOR_PRINCIPLES}\n${VIDEO_DERIVED_PROMPT}\n\nVIDEO EVIDENCE:\n${evidence}`
          : `${AI_BEHAVIOR_PRINCIPLES}\n${VIDEO_RELATED_PROMPT}\n\nVIDEO EVIDENCE:\n${evidence}`;
      if (intent === INTENT_TYPE.UNCLEAR_NEEDS_CLARITY) systemPrompt += VIDEO_CLARIFY_PROMPT;
    } else {
      systemPrompt = `${AI_BEHAVIOR_PRINCIPLES}\n${CHAT_SYSTEM_PROMPT}`;
    }

    const modelMessages = await buildModelConversation({
      chatId: currentChatId,
      requestMessages: messages,
      systemPrompt,
      log,
    });

    const response = await openai.chat.completions.create({
      model: 'gpt-4o',
      messages: modelMessages,
      stream: true,
    });

    let fullAssistantResponse = '';
    const stream = new ReadableStream({
      async start(controller) {
        const encoder = new TextEncoder();
        try {
          for await (const chunk of response) {
            const text = chunk.choices[0]?.delta?.content || '';
            if (text) {
              fullAssistantResponse += text;
              controller.enqueue(encoder.encode(text));
            }
          }

          // 5. Persist Assistant Response
          if (currentChatId && fullAssistantResponse) {
            await persistChatMessage(currentChatId, 'assistant', fullAssistantResponse);
            await updateChatMetadata(currentChatId, {
              lastMessagePreview: fullAssistantResponse,
            });
            await compactChatHistory({ chatId: currentChatId, openai, log });
          }

          controller.close();
        } catch (e) {
          log.error('Streaming error', e);
          controller.close();
        }
      },
    });

    const headers = {
      'Content-Type': 'text/plain; charset=utf-8',
    };
    if (isNewChat && currentChatId) {
      headers['x-chat-id'] = currentChatId;
    }

    return new Response(stream, { headers });
  } catch (err) {
    log.error('Fatal error', err);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
