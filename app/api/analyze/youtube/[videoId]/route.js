import { analyzeTone, analyzePacing, analyzeStructure, generateSummary } from '@/lib/analysis';
import { AIAgent } from '@/lib/ai-agent';
import { AnalysisSchema } from '@/lib/schemas';
import { extractVideoId } from '@/lib/extractVideoId';
import { requireAuth } from '@/lib/server-auth';

export async function POST(request, { params }) {
  const auth = await requireAuth(request);
  if (auth.error) {
    return auth.error;
  }

  const rawVideoId = (await params).videoId;
  const videoId = extractVideoId(decodeURIComponent(rawVideoId), 'youtube');
  const body = await request.json();
  const { description, platform } = body;
  const userId = auth.userId;

  if (!videoId) {
    return Response.json({ error: 'Video ID required' }, { status: 400 });
  }

  // ✅ CHECK CACHE FIRST
  const { supabase } = await import('@/lib/supabase');
  try {
    const { data: existing } = await supabase
      .from('video_analysis')
      .select('*')
      .eq('video_id', videoId)
      .single();

    if (existing?.hook_analysis) {
      console.log('[AnalyzeAPI:YT] Cache HIT:', videoId);

      // ✅ RECORD USER-VIDEO MAPPING EVEN ON CACHE HIT
      if (userId) {
        console.log('[AnalyzeAPI:YT] Recording Cache Mapping:', { userId, videoId });
        const { error: mapErr } = await supabase.from('user_video_analysis').upsert({
          user_id: userId,
          video_id: videoId,
          created_at: new Date().toISOString()
        }, { onConflict: 'user_id, video_id' });
        if (mapErr) console.error('[AnalyzeAPI:YT] Mapping Error (Cache):', mapErr.message || mapErr);
        else console.log('[AnalyzeAPI:YT] Mapping Saved (Cache)');
      } else {
        console.warn('[AnalyzeAPI:YT] Skip Mapping (Cache): invalid userId', userId);
      }

      return Response.json({
        fullText: existing.transcript || '',
        transcript: [], // Client expects array but if we have fullText it usually suffices or client handles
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
    console.warn('[AnalyzeAPI:YT] Cache check failed:', e.message);
  }

  let fullText = '';
  let transcriptSegments = [];

  // If it's TikTok or Instagram, prioritize the provided description/caption
  if ((platform === 'tiktok' || platform === 'instagram') && description) {
    fullText = description;
    transcriptSegments = [{ text: description, offset: 0, duration: 0 }];
  }
  // For YouTube, try fetching transcript
  else {
    const apiToken = process.env.YOUTUBE_TRANSCRIPT_API_TOKEN;

    if (apiToken) {
      try {
        const response = await fetch('https://www.youtube-transcript.io/api/transcripts', {
          method: 'POST',
          headers: {
            'Authorization': `Basic ${apiToken}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            ids: [videoId]
          })
        });

        const data = await response.json();

        if (response.ok) {
          if (Array.isArray(data) && data.length > 0) {
            if (data[0].tracks && Array.isArray(data[0].tracks) && data[0].tracks.length > 0) {
              transcriptSegments = data[0].tracks[0].transcript;
            } else if (data[0].transcript && Array.isArray(data[0].transcript)) {
              transcriptSegments = data[0].transcript;
            } else if (Array.isArray(data[0])) {
              transcriptSegments = data[0];
            }
          } else if (data && typeof data === 'object') {
            // Handle object format (omitted for brevity, assume similar robust logic or simplifed)
            // Using simplified extraction for now based on previous robust code
            if (Array.isArray(data.transcript)) transcriptSegments = data.transcript;
            else if (data[videoId] && Array.isArray(data[videoId])) transcriptSegments = data[videoId];
          }
        }
      } catch (error) {
        console.error('Transcript API failed:', error);
        // Fallback to description if transcript fetch fails
      }
    }
  }

  // Fallback to description if transcript is still empty (and we have a description)
  if ((!transcriptSegments || transcriptSegments.length === 0) && description) {
    fullText = description;
    transcriptSegments = [{ text: description, offset: 0, duration: 0 }];
  } else if (transcriptSegments && transcriptSegments.length > 0) {
    // Normalize segments if they came from API
    const normalizedSegments = transcriptSegments.map(segment => {
      if (typeof segment === 'string') return { text: segment, offset: 0, duration: 0 };
      return {
        text: segment.text || '',
        offset: parseFloat(segment.offset || segment.start || segment.startTime || 0) * 1000,
        duration: parseFloat(segment.duration || segment.dur || 0) * 1000
      };
    });
    fullText = normalizedSegments.map(s => s.text).join(' ').trim();
    transcriptSegments = normalizedSegments;
  }

  if (!fullText) {
    return Response.json({
      error: 'No transcript or description available for analysis.'
    }, { status: 404 });
  }

  try {
    const systemPrompt = `You are an expert video content analyst specializing in viral short-form content (TikTok, Instagram Reels, YouTube Shorts).

Analyze this video transcript and provide a detailed breakdown be as elaborate as possible do not give short content give as much detail as you can:

VIDEO DESCRIPTION: "${description || 'Unknown'}"
TRANSCRIPT:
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
    "description": "A paragraph explaining how this video format works and why it's effective for this type of content",
    "bestFor": "What types of topics or goals this structure works best for (e.g., 'Mutual education, step-by-step processes, simplifying complex subjects')",
    "justification": "Explain specifically why this video follows this structure, referencing specific parts of the transcript",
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
- For structure.description, write a full paragraph explaining the format
- For structure.justification, reference specific moments in the transcript
- Set hasCTA to false if there's no call-to-action at the end`;

    const userPrompt = `TOPIC: ${description || 'Unknown'}\n\nCONTENT:\n${fullText}`;

    const aiAnalysis = await AIAgent.generateStructured({
      systemPrompt,
      userPrompt,
      schema: AnalysisSchema,
      provider: "openai",
      modelName: "gpt-4o-mini"
    });

    // ✅ SAVE TO DATABASE
    const { supabase } = await import('@/lib/supabase');
    const videoUrl = `https://www.youtube.com/watch?v=${videoId}`;

    const { error: insertError } = await supabase.from('video_analysis').upsert({
      video_id: videoId,
      platform: 'youtube',
      video_url: videoUrl,
      transcript: fullText,
      comprehensive_analysis: aiAnalysis.topInsight || '',
      hook_analysis: aiAnalysis.hook || {},
      structure_analysis: aiAnalysis.structure || {},
      style_analysis: aiAnalysis.style || {},
    }, { onConflict: 'video_id' });

    if (insertError) {
      console.warn('[AnalyzeAPI:YT] Supabase INSERT error:', insertError.message);
    } else {
      console.log('[AnalyzeAPI:YT] Analysis saved to DB:', videoId);

      // Log the unlock
      if (userId) {
        await supabase.from('user_video_analysis').upsert({
          video_id: videoId,
          user_id: userId
        }, { onConflict: 'user_id,video_id' });
      }
    }

    // ✅ RECORD USER-VIDEO MAPPING FOR NEW ANALYSIS
    if (userId) {
      console.log('[AnalyzeAPI:YT] Recording New Mapping:', { userId, videoId });
      const { error: mapErr } = await supabase.from('user_video_analysis').upsert({
        user_id: userId,
        video_id: videoId,
        created_at: new Date().toISOString()
      }, { onConflict: 'user_id, video_id' });
      if (mapErr) console.error('[AnalyzeAPI:YT] Mapping Error (New):', mapErr.message || mapErr);
      else console.log('[AnalyzeAPI:YT] Mapping Saved (New)');
    } else {
      console.warn('[AnalyzeAPI:YT] Skip Mapping (New): invalid userId', userId);
    }

    return Response.json({
      fullText: fullText,
      transcript: transcriptSegments,
      analysis: aiAnalysis
    });
  } catch (error) {
    console.error('Analysis error:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
}
