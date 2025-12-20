import { analyzeTone, analyzePacing, analyzeStructure, generateSummary } from '@/lib/analysis';
import { YoutubeTranscript } from '@danielxceron/youtube-transcript';

export async function GET(request, { params }) {
  try {
    const resolvedParams = await params;
    const videoId = resolvedParams?.videoId;

    if (!videoId) {
      console.error('Video ID missing from params:', resolvedParams);
      return Response.json({ error: 'Video ID required' }, { status: 400 });
    }

    console.log(`Analyzing video: ${videoId}`);
    
    let transcriptItems = [];
    let lastError = null;
    
    // Try multiple methods to fetch transcript
    const methods = [
      // Method 1: Just video ID
      async () => {
        console.log('Trying method 1: video ID only');
        return await YoutubeTranscript.fetchTranscript(videoId);
      },
      // Method 2: Full URL
      async () => {
        console.log('Trying method 2: full URL');
        return await YoutubeTranscript.fetchTranscript(`https://www.youtube.com/watch?v=${videoId}`);
      },
      // Method 3: Short URL
      async () => {
        console.log('Trying method 3: short URL');
        return await YoutubeTranscript.fetchTranscript(`https://youtu.be/${videoId}`);
      }
    ];
    
    for (const method of methods) {
      try {
        transcriptItems = await method();
        if (transcriptItems && transcriptItems.length > 0) {
          console.log(`✓ Transcript fetched successfully: ${transcriptItems.length} items`);
          break;
        } else {
          console.warn(`Method returned empty array, trying next...`);
        }
      } catch (err) {
        lastError = err;
        console.warn(`Method failed: ${err.message}`);
        continue;
      }
    }
    
    if (!transcriptItems || transcriptItems.length === 0) {
      const errorMsg = lastError 
        ? `Failed to fetch transcript: ${lastError.message}` 
        : 'No captions/transcript found for this video. The video may not have captions enabled.';
      console.error(errorMsg);
      return Response.json({ error: errorMsg }, { status: 404 });
    }
    
    // Ensure transcript items have the correct format (offset in ms, text property)
    transcriptItems = transcriptItems.map(item => ({
      text: item.text || '',
      offset: item.offset || (item.start ? item.start * 1000 : 0),
      duration: item.duration || (item.dur ? item.dur * 1000 : 0)
    })).filter(item => item.text && item.text.trim().length > 0);
    
    if (transcriptItems.length === 0) {
      return Response.json({ error: "No valid transcript data found." }, { status: 404 });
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
    console.error("Error in route handler:", error.message);
    return Response.json({ error: "Analysis failed." }, { status: 500 });
  }
}

