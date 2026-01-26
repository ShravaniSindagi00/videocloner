import { NextResponse } from 'next/server';
import { perplexity } from '@/lib/perplexity';

/**
 * POST /api/ai/research
 * Researches a topic using Perplexity API for real web research
 */
export async function POST(req) {
    try {
        const { topic } = await req.json();

        if (!topic || typeof topic !== 'string' || topic.trim().length === 0) {
            return NextResponse.json(
                { error: 'Topic is required and must be a non-empty string' },
                { status: 400 }
            );
        }

        // Use Perplexity for real web research
        const result = await perplexity.research(topic.trim());

        return NextResponse.json({
            success: true,
            data: {
                summary: result.summary,
                citations: result.citations || [],
                topic: topic.trim()
            }
        });

    } catch (error) {
        console.error('Research API Error:', error);
        return NextResponse.json(
            {
                error: 'Failed to research topic',
                details: error.message
            },
            { status: 500 }
        );
    }
}
