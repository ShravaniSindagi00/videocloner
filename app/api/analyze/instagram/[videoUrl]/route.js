import { analyzeTone, analyzePacing, analyzeStructure, generateSummary } from '@/lib/analysis';
import { AIAgent } from '@/lib/ai-agent';
import { AnalysisSchema } from '@/lib/schemas';
import axios from 'axios';

export async function POST(request, { params }) {
    const { videoUrl } = await params;
    const body = await request.json();
    const { description } = body;

    let fullText = '';
    let transcriptSegments = [];

    // Fetch transcript from ScrapeCreators
    // Fetch transcript from Supadata
    try {
        const decodedUrl = decodeURIComponent(videoUrl);
        console.log(decodedUrl, "decodedUrl");
        const API_KEY = process.env.SUPADATA_API_KEY;

        const { data: initialData } = await axios.get(
            `https://api.supadata.ai/v1/transcript`,
            {
                params: {
                    url: decodedUrl,
                    text: true,
                    mode: 'auto'
                },
                headers: { 'x-api-key': API_KEY || '' }
            }
        );

        console.log(initialData, "instagram data");

        if (initialData) {
            let text = '';
            if (initialData.jobId) {
                // Polling logic
                console.log(`[Analyze] IG Job ID: ${initialData.jobId}`);
                const POLL_INTERVAL = 2000;
                const MAX_ATTEMPTS = 30;
                let complete = false;

                for (let i = 0; i < MAX_ATTEMPTS && !complete; i++) {
                    await new Promise(r => setTimeout(r, POLL_INTERVAL));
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
                text = initialData.content || initialData.transcript || initialData.text || '';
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
        // Create a dummy segment for the description
        transcriptSegments = [{ text: description, offset: 0, duration: 0 }];
    }

    if (!fullText) {
        return Response.json({
            error: 'No description available for analysis.'
        }, { status: 404 });
    }

    try {
        const systemPrompt = `You are an expert video content analyst specializing in viral short-form content (Instagram Reels).

Analyze this Instagram content and provide a detailed breakdown. Be as elaborate as possible - do not give short content, give as much detail as you can:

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
  "topInsight": "The single most valuable insight about this video",
  "actionableAdvice": "One specific thing to do differently next time"
}

IMPORTANT: 
- Return ONLY the JSON object, no other text
- For structure.description, write a full paragraph explaining the format
- For structure.justification, reference specific moments
- Set hasCTA to false if there's no call-to-action`;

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
