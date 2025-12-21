import { analyzeTone, analyzePacing, analyzeStructure, generateSummary } from '@/lib/analysis';

export async function GET(request, { params }) {
  const { videoId } = await params;

  if (!videoId) {
    return Response.json({ error: 'Video ID required' }, { status: 400 });
  }

  const apiToken = "6947b0dd030952c0bc8dab7f";
  
  if (!apiToken) {
    return Response.json({ error: 'YouTube Transcript API token not configured' }, { status: 500 });
  }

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
    console.log('Transcript API response:', data);

    if (!response.ok) {
      console.error('Transcript API error response:', JSON.stringify({
        status: response.status,
        statusText: response.statusText,
        videoId,
        errorData: data
      }, null, 2));
      const errorMessage = data.error || data.message || data.detail?.[0]?.msg || JSON.stringify(data.detail) || `Transcript API error: ${response.status} ${response.statusText}`;
      return Response.json({ error: errorMessage }, { status: response.status });
    }

    // Log the actual response structure for debugging
    console.log('Transcript API response structure:', {
      isArray: Array.isArray(data),
      keys: !Array.isArray(data) ? Object.keys(data) : 'N/A',
      firstItemKeys: Array.isArray(data) && data.length > 0 ? Object.keys(data[0]) : 'N/A',
      dataType: typeof data,
      dataPreview: JSON.stringify(data).substring(0, 500)
    });

    let transcriptSegments = null;

    // Handle different possible response formats
    // Format 1: Array with tracks property (current API format)
    // [{ id: "videoId", tracks: [{ language: "en", transcript: [...] }] }]
    if (Array.isArray(data) && data.length > 0) {
      if (data[0].tracks && Array.isArray(data[0].tracks) && data[0].tracks.length > 0) {
        // Get the first track's transcript
        transcriptSegments = data[0].tracks[0].transcript;
      } else if (data[0].transcript && Array.isArray(data[0].transcript)) {
        transcriptSegments = data[0].transcript;
      } else if (Array.isArray(data[0])) {
        // Format: [[{text, offset, duration}, ...]]
        transcriptSegments = data[0];
      }
    }
    // Format 2: Object with transcript property
    // { transcript: [...] } or { [videoId]: { transcript: [...] } }
    else if (data && typeof data === 'object') {
      if (Array.isArray(data.transcript)) {
        transcriptSegments = data.transcript;
      } else if (data[videoId] && Array.isArray(data[videoId].transcript)) {
        transcriptSegments = data[videoId].transcript;
      } else if (data[videoId] && Array.isArray(data[videoId])) {
        transcriptSegments = data[videoId];
      }
      // Try to find any array property that might be the transcript
      else {
        for (const key in data) {
          if (Array.isArray(data[key])) {
            const firstItem = data[key][0];
            if (firstItem && (firstItem.text !== undefined || firstItem.transcript !== undefined)) {
              transcriptSegments = data[key];
              break;
            }
          } else if (data[key] && typeof data[key] === 'object' && Array.isArray(data[key].transcript)) {
            transcriptSegments = data[key].transcript;
            break;
          }
        }
      }
    }

    if (!transcriptSegments || !Array.isArray(transcriptSegments) || transcriptSegments.length === 0) {
      console.error('Could not extract transcript from response:', JSON.stringify(data, null, 2));
      return Response.json({ 
        error: 'Could not extract transcript from API response. The video may not have captions available.',
        debug: {
          responseType: Array.isArray(data) ? 'array' : typeof data,
          responseKeys: !Array.isArray(data) ? Object.keys(data) : data.length > 0 ? Object.keys(data[0]) : []
        }
      }, { status: 500 });
    }

    // Normalize transcript segments - handle different formats
    const normalizedSegments = transcriptSegments.map(segment => {
      // Handle different segment formats
      if (typeof segment === 'string') {
        return { text: segment, offset: 0, duration: 0 };
      }
      if (segment.text !== undefined) {
        // Handle start/dur format (strings in seconds) - convert to milliseconds
        let offset = 0;
        let duration = 0;
        
        if (segment.start !== undefined) {
          // Convert from seconds (string or number) to milliseconds
          offset = typeof segment.start === 'string' 
            ? parseFloat(segment.start) * 1000 
            : segment.start * 1000;
        } else if (segment.offset !== undefined) {
          offset = typeof segment.offset === 'string' 
            ? parseFloat(segment.offset) * 1000 
            : segment.offset;
        } else if (segment.startTime !== undefined) {
          offset = typeof segment.startTime === 'string' 
            ? parseFloat(segment.startTime) * 1000 
            : segment.startTime * 1000;
        }
        
        if (segment.dur !== undefined) {
          // Convert from seconds (string or number) to milliseconds
          duration = typeof segment.dur === 'string' 
            ? parseFloat(segment.dur) * 1000 
            : segment.dur * 1000;
        } else if (segment.duration !== undefined) {
          duration = typeof segment.duration === 'string' 
            ? parseFloat(segment.duration) * 1000 
            : segment.duration;
        }
        
        return {
          text: segment.text || '',
          offset: offset,
          duration: duration
        };
      }
      return { text: String(segment), offset: 0, duration: 0 };
    });

    // Extract the transcript text from the segments
    const fullText = normalizedSegments
      .map(segment => segment.text || '')
      .join(' ')
      .trim();
    
    if (!fullText || fullText.length === 0) {
      return Response.json({ 
        error: 'Transcript is empty. The video may not have captions available.'
      }, { status: 500 });
    }

    // Generate analysis data
    const tone = analyzeTone(fullText);
    const pacing = analyzePacing(normalizedSegments);
    const structureSegments = analyzeStructure(normalizedSegments);
    const summary = generateSummary(fullText);
    
    // Extract hook text (first 15 seconds)
    const hookEnd = Math.min(15000, normalizedSegments.length > 0 
      ? (normalizedSegments[normalizedSegments.length - 1].offset + normalizedSegments[normalizedSegments.length - 1].duration)
      : 15000);
    const hookText = normalizedSegments
      .filter(t => t.offset < hookEnd)
      .map(t => t.text)
      .join(' ')
      .substring(0, 200);
    
    // Determine hook type based on content
    let hookType = "Question Hook";
    let hookDescription = "Opens with a question to engage viewers";
    if (hookText.toLowerCase().includes('imagine') || hookText.toLowerCase().includes('picture this')) {
      hookType = "Scenario Hook";
      hookDescription = "Creates a relatable scenario or mental image";
    } else if (hookText.match(/^\d+/) || hookText.toLowerCase().includes('top') || hookText.toLowerCase().includes('ways')) {
      hookType = "List Hook";
      hookDescription = "Uses a numbered list or countdown format";
    } else if (hookText.toLowerCase().includes('secret') || hookText.toLowerCase().includes('never') || hookText.toLowerCase().includes('hidden')) {
      hookType = "Revelation Hook";
      hookDescription = "Promises to reveal something unknown or surprising";
    }
    
    return Response.json({
      fullText: fullText,
      transcript: normalizedSegments,
      analysis: {
        summary: summary,
        hook: {
          type: hookType,
          description: hookDescription,
          text: hookText,
          justification: `The opening segment uses a ${hookType.toLowerCase()} approach, which is effective for ${hookDescription.toLowerCase()}.`
        },
        structure: {
          type: structureSegments.length > 0 ? "Three-Act Structure" : "Linear",
          segments: structureSegments.map(s => ({
            type: s.type,
            time: s.time,
            content: s.content
          })),
          justification: `The video follows a clear ${structureSegments.length > 0 ? 'three-act structure' : 'linear progression'} with distinct segments for hook, body, and conclusion.`
        },
        style: {
          tone: tone,
          pacing: pacing
        }
      }
    });
  } catch (error) {
    console.error('Transcript fetch error:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
}

