import { analyzeTone, analyzePacing, analyzeStructure, generateSummary } from '@/lib/analysis';
import { AIAgent } from '@/lib/ai-agent';
import { AnalysisSchema } from '@/lib/schemas';
import axios from 'axios';

// TikTok analysis mirrors the Instagram flow: fetch transcript/caption via Supadata
// then run the same structured analysis schema.
export async function POST(request, { params }) {
  const { videoUrl } = await params;
  const body = await request.json();
  const { description, userId } = body;

  // ✅ CHECK CACHE FIRST
  const { supabase } = await import('@/lib/supabase');
  try {
    const decodedUrl = decodeURIComponent(videoUrl);
    
    // Extract video ID from URL if possible (consistent with save logic)
    let videoId = decodedUrl;
    if (decodedUrl.includes('/video/')) {
        videoId = decodedUrl.split('/video/')[1].split(/[?#\s]/)[0];
    } else if (decodedUrl.includes('/v/')) {
        videoId = decodedUrl.split('/v/')[1].split(/[?#\s]/)[0];
    }

    const { data: existing } = await supabase
      .from('video_analysis')
      .select('*')
      .eq('video_id', videoId)
      .single();

    if (existing?.hook_analysis) {
        console.log('[AnalyzeAPI:TT] Cache HIT:', videoId);

        // ✅ RECORD USER-VIDEO MAPPING EVEN ON CACHE HIT
        if (userId && !isNaN(Number(userId))) {
          console.log('[AnalyzeAPI:TT] Recording Cache Mapping:', { userId: Number(userId), videoId });
          const { error: mapErr } = await supabase.from('user_video_analysis').upsert({
            user_id: Number(userId),
            video_id: videoId,
            created_at: new Date().toISOString()
          }, { onConflict: 'user_id, video_id' });
          if (mapErr) console.error('[AnalyzeAPI:TT] Mapping Error (Cache):', mapErr.message || mapErr);
          else console.log('[AnalyzeAPI:TT] Mapping Saved (Cache)');
        } else {
          console.warn('[AnalyzeAPI:TT] Skip Mapping (Cache): invalid userId', userId);
        }

        return Response.json({
            fullText: existing.transcript || '',
            transcript: [],
            analysis: {
                hook: existing.hook_analysis,
                structure: existing.structure_analysis,
                style: existing.style_analysis,
                topInsight: existing.comprehensive_analysis,
                cached: true
            }
        });
    }
  } catch (e) {
    console.warn('[AnalyzeAPI:TT] Cache check failed:', e.message);
  }

  let fullText = '';
  let transcriptSegments = [];

  try {
    const decodedUrl = decodeURIComponent(videoUrl);
    const API_KEY = process.env.SUPADATA_API_KEY;

    const { data: initialData } = await axios.get(
      'https://api.supadata.ai/v1/transcript',
      {
        params: {
          url: decodedUrl,
          text: true,
          mode: 'auto',
        },
        headers: { 'x-api-key': API_KEY || '' },
      }
    );

    if (initialData) {
      let text = '';

      if (initialData.jobId) {
        const POLL_INTERVAL = 2000;
        const MAX_ATTEMPTS = 30;
        let complete = false;

        for (let i = 0; i < MAX_ATTEMPTS && !complete; i++) {
          await new Promise((r) => setTimeout(r, POLL_INTERVAL));
          try {
            const { data: jobData } = await axios.get(
              `https://api.supadata.ai/v1/transcript/${initialData.jobId}`,
              { headers: { 'x-api-key': API_KEY || '' } }
            );

            if (jobData.status === 'completed') {
              text = jobData.content || '';
              complete = true;
            } else if (jobData.status === 'failed') {
              throw new Error('Analysis job failed');
            }
          } catch (err) {
            console.warn('Polling error:', err.message);
          }
        }
      } else {
        text =
          initialData.content ||
          initialData.transcript ||
          initialData.text ||
          '';
      }

      fullText = text;

      if (fullText && transcriptSegments.length === 0) {
        transcriptSegments = [{ text: fullText, offset: 0, duration: 0 }];
      }
    }
  } catch (error) {
    console.warn('Failed to fetch transcript from Supadata:', error.message);
  }

  // Fallback to provided description/caption
  if (!fullText && description) {
    fullText = description;
    transcriptSegments = [{ text: description, offset: 0, duration: 0 }];
  }

  if (!fullText) {
    return Response.json(
      { error: 'No description available for analysis.' },
      { status: 404 }
    );
  }

  try {
    const systemPrompt = `You are an expert video content analyst specializing in viral short-form content (TikTok).

Analyze this TikTok content and provide a detailed breakdown. Be as elaborate as possible:

DESCRIPTION: "${description || 'Unknown'}"
CONTENT:
"""
${fullText}
"""

Provide your expert analysis in this exact JSON format:
{
  "hook": {
    "type": "question|statement|controversy|story|statistic|vulnerability|command|other",
    "text": "The exact opening hook text (first 1-2 sentences)",
    "score": 1-10,
    "strengths": ["2-3 things in detail that work well about this hook"]
  },
  "structure": {
    "type": "Tutorial|Story|Rant|Review|Listicle|Day-in-life|Transformation|Educational|Behind-the-scenes|Other",
    "description": "A full paragraph explaining how this video format works and why it's effective for this type of content",
    "bestFor": "What types of topics or goals this structure works best for",
    "justification": "Explain specifically why this video follows this structure, referencing specific content",
    "hasCTA": true/false,
    "score": 1-10
  },
  "style": {
    "tone": "casual|professional|comedic|educational|inspirational|dramatic|conversational",
    "energy": "high|medium|low",
    "vocabularyLevel": "simple|accessible|technical|advanced",
    "personalityMarkers": ["3-5 unique stylistic elements that define this creator's voice"],
    "comparableTo": "A popular creator or content style this resembles",
    "score": 1-10
  },
  "overallScore": 1-10,
  "topInsight": "The single most valuable insight about this video"
}

IMPORTANT:
- Return ONLY the JSON object, no other text
- For structure.description, write a full paragraph
- For structure.justification, reference specific moments
- Set hasCTA to false if there's no call-to-action`;

    const userPrompt = `TOPIC: ${description || 'Unknown'}\n\nCONTENT:\n${fullText}`;

    const aiAnalysis = await AIAgent.generateStructured({
      systemPrompt,
      userPrompt,
      schema: AnalysisSchema,
      provider: 'openai',
      modelName: 'gpt-4o-mini',
    });

    // ✅ SAVE TO DATABASE
    const { supabase } = await import('@/lib/supabase');
    const decodedUrl = decodeURIComponent(videoUrl);
    
    // Extract video ID from URL if possible (fallback to URL)
    let videoId = decodedUrl;
    if (decodedUrl.includes('/video/')) {
        videoId = decodedUrl.split('/video/')[1].split(/[?#\s]/)[0];
    } else if (decodedUrl.includes('/v/')) {
        videoId = decodedUrl.split('/v/')[1].split(/[?#\s]/)[0];
    }

    const { error: insertError } = await supabase.from('video_analysis').upsert({
      video_id: videoId,
      platform: 'tiktok',
      video_url: decodedUrl,
      transcript: fullText,
      comprehensive_analysis: aiAnalysis.topInsight || '',
      hook_analysis: aiAnalysis.hook || {},
      structure_analysis: aiAnalysis.structure || {},
      style_analysis: aiAnalysis.style || {},
    }, { onConflict: 'video_id' });

    if (insertError) {
      console.warn('[AnalyzeAPI:TT] Supabase INSERT error:', insertError.message);
    } else {
      console.log('[AnalyzeAPI:TT] Analysis saved to DB:', videoId);
    }

    // ✅ RECORD USER-VIDEO MAPPING FOR NEW ANALYSIS
    if (userId && !isNaN(Number(userId))) {
      console.log('[AnalyzeAPI:TT] Recording New Mapping:', { userId: Number(userId), videoId });
      const { error: mapErr } = await supabase.from('user_video_analysis').upsert({
        user_id: Number(userId),
        video_id: videoId,
        created_at: new Date().toISOString()
      }, { onConflict: 'user_id, video_id' });
      if (mapErr) console.error('[AnalyzeAPI:TT] Mapping Error (New):', mapErr.message || mapErr);
      else console.log('[AnalyzeAPI:TT] Mapping Saved (New)');
    } else {
      console.warn('[AnalyzeAPI:TT] Skip Mapping (New): invalid userId', userId);
    }

    return Response.json({
      fullText,
      transcript: transcriptSegments,
      analysis: aiAnalysis,
    });
  } catch (error) {
    console.error('Analysis error:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
}