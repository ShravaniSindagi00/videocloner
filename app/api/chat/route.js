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



/* -------------------- MAIN HANDLER -------------------- */


export async function POST(req) {
  try {
    const { messages } = await req.json();
    
    // Initialize OpenAI
    const openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY
    });

    const lastUserMessage = messages[messages.length - 1]?.content || '';
    
    // Check if current message OR any previous message has a video
    // We prioritize the latest video found in the conversation
    let videoMessage = messages.slice().reverse().find(m => containsVideoLink(m.content))?.content;
    
    // If no video in history, we stay in chat only mode
    // If there is a video, we assume the user is still discussing it unless they explicitly change context
    const hasVideo = !!videoMessage;
    const inputType = hasVideo ? INPUT_TYPE.VIDEO : INPUT_TYPE.CHAT_ONLY;

    let videoAnalysis = null;
    let transcriptText = '';

    if (inputType === INPUT_TYPE.VIDEO) {
      // Extract from the message that ACTUALLY contained the video
      const info = extractVideoInfo(videoMessage);
      
      if (info?.id) {
        // 1. Check Cache
        const { data: existing } = await supabase
          .from('video_analysis')
          .select('*')
          .eq('video_id', info.id)
          .single();

        if (existing && existing.comprehensive_analysis && existing.comprehensive_analysis.length > 50) {
           videoAnalysis = existing;
           transcriptText = existing.transcript || '';
        } else {
           try {
             // Silencing inline analysis logs for cleaner production output
             const analyzer = new VideoAnalyzer(() => {});
             
             // analyzer takes URL
             let targetUrl = info.id.startsWith('http') ? info.id : null;
             
             if (!targetUrl) {
                if (info.platform === 'youtube') {
                  targetUrl = `https://www.youtube.com/watch?v=${info.id}`;
                } else if (info.platform === 'instagram') {
                   // Ensure we have a valid URL structure
                   targetUrl = `https://www.instagram.com/reel/${info.id}/`;
                } else if (info.platform === 'tiktok') {
                   targetUrl = `https://www.tiktok.com/@${info.handle || 'user'}/video/${info.id}`;
                } else {
                   // Fallback: use extracted URL or original message
                   const match = videoMessage.match(/(https?:\/\/[^\s]+)/);
                   targetUrl = match ? match[0] : videoMessage;
                }
             }
             
             const results = await analyzer.analyze(targetUrl); 
             
             // Save to DB
             const { error: insertError } = await supabase.from('video_analysis').insert({
                video_id: info.id,
                platform: info.platform,
                video_url: videoMessage, // generic url used 
                visual_summary: results.visual_summary,
                transcript: results.transcript,
                audio_summary: results.audio_summary,
                comprehensive_analysis: results.comprehensive_analysis,
                scene_details: results.scene_details // New structured data
             });

             if (insertError) console.error('[ChatAPI] Supabase INSERT ERROR:', insertError);

             videoAnalysis = results;
             transcriptText = results.transcript || '';
           } catch (e) {
             console.error('[ChatAPI] Inline analysis CRITICAL_FAILURE:', e);
             const transcriptResult = await getTranscriptFromInput(videoMessage);
             transcriptText = transcriptResult?.transcript || '';
           }
        }
      }
    }

    // Determine intent (simplified for OpenAI or keep using specialized call if strictness needed)
    // For simplicity/speed we'll skip the separate intent classification call and bake it into system instructions
    // or just assume standard helpful behavior unless explicitly needed. 
    // To match previous behavior precisely:
    const intent = await classifyUserIntent(openai, lastUserMessage); // Adjusted helper below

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

    // Construct OpenAI messages
    const openAIMessages = [
        { role: 'system', content: systemPrompt },
        ...messages
    ];

    const response = await openai.chat.completions.create({
        model: 'gpt-4o', // or gpt-4-turbo
        messages: openAIMessages,
        stream: true,
    });

    const stream = new ReadableStream({
      async start(controller) {
        const encoder = new TextEncoder();
        for await (const chunk of response) {
          const text = chunk.choices[0]?.delta?.content || '';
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

// Helper to use OpenAI for intent
async function classifyUserIntent(openai, userMessage) {
  try {
    const completion = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        { role: "system", content: INTENT_ASSIST_PROMPT },
        { role: "user", content: userMessage }
      ],
      response_format: { type: "json_object" }
    });
    
    return safeParseIntent(completion.choices[0].message.content);
  } catch {
    return INTENT_TYPE.UNDERSTAND_ONLY;
  }
}
