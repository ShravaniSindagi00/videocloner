import { analyzeTone, analyzePacing, analyzeStructure, generateSummary } from '@/lib/analysis';
import { AIAgent } from '@/lib/ai-agent';
import { AnalysisSchema } from '@/lib/schemas';

export async function POST(request, { params }) {
  const { videoId } = await params;
  const body = await request.json();
  const { description, platform } = body;

  if (!videoId) {
    return Response.json({ error: 'Video ID required' }, { status: 400 });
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
    const systemPrompt = `You are an elite viral video strategist. Analyze the provided transcript/content and provide a deep, high-value analysis for a video creator. 
    Focus on psychological triggers, retention patterns, and actionable improvements.
    
    Structure your response according to the provided schema.
    - overallScore: 0-10
    - overallJustification: 1-2 sentences explaining the score.
    - hook: score, text (first 3-5 seconds), type (e.g., Scenario, Question, Contradiction), strengths (3 points).
    - structure: score, type (e.g., Story, Educational, Listicle), description, bestFor (who is this format for), justification, ctaStatus (e.g., "No CTA", "Strong CTA at 0:45").
    - style: score, tags (3-4 words), personalityMarkers (3-4 traits), styleResembles (comparisons to other famous creators).`;

    const userPrompt = `TOPIC: ${description || 'Unknown'}\n\nCONTENT:\n${fullText}`;

    const aiAnalysis = await AIAgent.generateStructured({
      systemPrompt,
      userPrompt,
      schema: AnalysisSchema,
      provider: "openai",
      modelName: "gpt-4o-mini"
    });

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

