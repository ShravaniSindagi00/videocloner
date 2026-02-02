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
