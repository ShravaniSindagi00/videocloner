import { NextResponse } from 'next/server';
import { processTranscriptPipeline, resolveProcessingUrl } from '@/lib/video/understanding';
import { TRANSCRIPT_FETCH_FAILED_MESSAGE } from '@/lib/transcript/pipeline-policy';

export async function POST(req) {
    try {
        const { url, platform, videoId, userId } = await req.json();

        if (!platform) {
            return NextResponse.json({ error: 'Platform is required' }, { status: 400 });
        }

        const input = url || videoId;
        if (!input) {
            return NextResponse.json({ error: 'A video URL or videoId is required' }, { status: 400 });
        }

        const resolved = resolveProcessingUrl(input, platform);
        const result = await processTranscriptPipeline({
            url: resolved.url,
            platform: resolved.platform || platform,
            userId,
            log: (message) => console.log(`[SocialTranscript] ${message}`),
        });

        return NextResponse.json({
            success: true,
            transcript: result.transcript || '',
            source: result.source || 'unknown',
            platform: resolved.platform || platform,
        });
    } catch (error) {
        console.error('[SocialTranscript API] Fatal error:', error);

        const message = error?.message || TRANSCRIPT_FETCH_FAILED_MESSAGE;
        const status = message === TRANSCRIPT_FETCH_FAILED_MESSAGE ? 502 : 500;

        return NextResponse.json({
            success: false,
            error: message,
        }, { status });
    }
}
