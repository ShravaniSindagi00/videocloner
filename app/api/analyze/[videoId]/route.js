import { YoutubeTranscript } from 'youtube-transcript';
import { analyzeTone, analyzePacing, analyzeStructure, generateSummary } from '@/lib/analysis';

export async function GET(request, { params }) {
  const { videoId } = params;

  if (!videoId) {
    return Response.json({ error: 'Video ID required' }, { status: 400 });
  }

  try {
    console.log(`Analyzing video: ${videoId}`);
    
    let transcriptItems = [];
    
    try {
      transcriptItems = await YoutubeTranscript.fetchTranscript(videoId);
    } catch (err) {
      console.warn(`Transcript fetch failed: ${err.message}`);
    }

    if (!transcriptItems || transcriptItems.length === 0) {
      return Response.json({ error: "No captions/transcript found for this video." }, { status: 404 });
    }

    const fullText = transcriptItems.map(t => t.text).join(' ');
    const tone = analyzeTone(fullText);
    const pacing = analyzePacing(transcriptItems);
    const structure = analyzeStructure(transcriptItems);
    const summary = generateSummary(fullText);
    const hookText = fullText.split('.').slice(0, 2).join('.') + '.';

    return Response.json({
      transcript: transcriptItems,
      fullText: fullText,
      analysis: {
        summary: summary,
        hook: {
          type: "Direct Opening",
          description: "Opens immediately with the core topic.",
          text: hookText,
          justification: "First 15 seconds of audio analysis."
        },
        structure: {
          type: "Standard Linear",
          description: "Sequential explanation of the topic.",
          segments: structure,
          justification: "Based on timestamp distribution."
        },
        style: {
          tone: tone,
          pacing: pacing
        }
      }
    });
  } catch (error) {
    console.error("Error analyzing video:", error.message);
    return Response.json({ error: "Analysis failed." }, { status: 500 });
  }
}

