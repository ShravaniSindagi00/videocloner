// Analysis API Route
import { analyzeTone, analyzePacing, analyzeStructure, generateSummary } from '@/lib/analysis';
import axios from 'axios';

export async function POST(request, { params }) {
    const { videoUrl } = await params;
    const body = await request.json();
    const { description } = body;

    let fullText = '';
    let transcriptSegments = [];

    // Fetch transcript from ScrapeCreators
    try {
        const decodedUrl = decodeURIComponent(videoUrl);
        console.log(decodedUrl, "decodedUrl");
        const { data } = await axios.get(
            `https://api.scrapecreators.com/v2/instagram/media/transcript?url=${decodedUrl}`,
            {
                headers: {
                    'x-api-key': ''
                }
            }
        );

        console.log(data, "instagram data")
        if (data) {
            if (typeof data === 'string') {
                fullText = data;
            } else if (data.transcript) {
                fullText = data.transcript;
            } else if (data.text) {
                fullText = data.text;
            }

            if (fullText && transcriptSegments.length === 0) {
                transcriptSegments = [{ text: fullText, offset: 0, duration: 0 }];
            }
        }
    } catch (error) {
        console.warn('Failed to fetch transcript from ScrapeCreators:', error.message);
    }

    // Fallback to provided description/caption
    if (!fullText && description) {
        fullText = description;
        // Create a dummy segment for the description
        transcriptSegments = [{ text: description, offset: 0, duration: 0 }];
    }

    if (!fullText) {
        return Response.json({
            error: 'No description available for analysis.'
        }, { status: 404 });
    }

    try {
        // Generate analysis data
        const tone = analyzeTone(fullText);
        const pacing = analyzePacing(transcriptSegments);
        const structureSegments = analyzeStructure(transcriptSegments);
        const summary = generateSummary(fullText);

        // Extract hook text (first 15 seconds or first 200 chars)
        const hookText = fullText.substring(0, 200);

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
                    text: hookText,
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
