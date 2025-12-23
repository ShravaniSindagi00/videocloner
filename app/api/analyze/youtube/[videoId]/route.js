// Analysis API Route
import { analyzeTone, analyzePacing, analyzeStructure, generateSummary } from '@/lib/analysis';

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
    // Generate analysis data
    const tone = analyzeTone(fullText);
    const pacing = analyzePacing(transcriptSegments);
    const structureSegments = analyzeStructure(transcriptSegments);
    const summary = generateSummary(fullText);

    // Extract hook text (first 15 seconds or first 200 chars)
    const hookEnd = 15000;
    const hookText = transcriptSegments.length > 0 && transcriptSegments[0].duration > 0
      ? transcriptSegments.filter(t => t.offset < hookEnd).map(t => t.text).join(' ')
      : fullText.substring(0, 200);

    // Determine hook type
    let hookType = "Question Hook";
    let hookDescription = "Opens with a question to engage viewers";
    if (hookText.toLowerCase().includes('imagine') || hookText.toLowerCase().includes('picture this')) {
      hookType = "Scenario Hook";
      hookDescription = "Creates a relatable scenario or mental image";
    } else if (hookText.match(/^\d+/) || hookText.toLowerCase().includes('top') || hookText.toLowerCase().includes('ways')) {
      hookType = "List Hook";
      hookDescription = "Uses a numbered list or countdown format";
    }

    return Response.json({
      fullText: fullText,
      transcript: transcriptSegments,
      analysis: {
        summary: summary,
        hook: {
          type: hookType,
          description: hookDescription,
          text: hookText.substring(0, 200),
          justification: `The opening uses a ${hookType.toLowerCase()} approach.`
        },
        structure: {
          type: structureSegments.length > 0 ? "Three-Act Structure" : "Linear",
          segments: structureSegments,
          justification: 'Analysis of content flow.'
        },
        style: {
          tone: tone,
          pacing: pacing
        }
      }
    });
  } catch (error) {
    console.error('Analysis error:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
}

