
import { YoutubeTranscript } from 'youtube-transcript';
import { NextResponse } from 'next/server';
import axios from 'axios';

const SUPADATA_API_KEY = process.env.SUPADATA_API_KEY;

async function pollSupadataJob(jobId) {
    const POLL_INTERVAL = 2000;
    const MAX_RETRIES = 30;

    for (let i = 0; i < MAX_RETRIES; i++) {
        await new Promise(r => setTimeout(r, POLL_INTERVAL));

        const { data } = await axios.get(
            `https://api.supadata.ai/v1/transcript/${jobId}`,
            { headers: { 'x-api-key': SUPADATA_API_KEY || '' } }
        );

        if (data.status === 'completed') {
            return extractTextFromSupadata(data.content || '');
        }

        if (data.status === 'failed') {
            throw new Error(data.error || 'Supadata job failed');
        }
    }

    throw new Error('Transcript generation timed out');
}

export async function POST(req) {
    try {
        const body = await req.json();
        const { videoId } = body;

        if (!videoId) {
            return NextResponse.json({ error: 'Video ID is required' }, { status: 400 });
        }

        let fullText = '';
        let source = 'none';

        // 1. Try native fetch
        try {
            const transcriptItems = await YoutubeTranscript.fetchTranscript(videoId);
            if (transcriptItems && transcriptItems.length > 0) {
                fullText = transcriptItems.map(item => item.text).join(' ');
                source = 'youtube-transcript-npm';
            }
        } catch (error) {
            console.error('NPM Transcript Fetch Error:', error.message);
        }

        // 2. Fallback to Supadata
        if (!fullText && SUPADATA_API_KEY) {
            try {
                console.log(`[YoutubeTranscript API] Falling back to Supadata for: ${videoId}`);
                const { data } = await axios.get(
                    `https://api.supadata.ai/v1/transcript`,
                    {
                        params: {
                            url: `https://www.youtube.com/watch?v=${videoId}`,
                            text: true,
                            mode: 'auto',
                        },
                        headers: { 'x-api-key': SUPADATA_API_KEY }
                    }
                );

                if (data.content) {
                    fullText = extractTextFromSupadata(data.content);
                    source = 'supadata-fallback';
                } else if (data.jobId) {
                    const content = await pollSupadataJob(data.jobId);
                    fullText = extractTextFromSupadata(content);
                    source = 'supadata-fallback-async';
                }
            } catch (e) {
                console.warn('[YoutubeTranscript API] Supadata fallback failed:', e.message);
            }
        }

        if (!fullText) {
            return NextResponse.json(
                { error: 'Captions are disabled or unavailable for this video.', success: false },
                { status: 500 }
            );
        }

        return NextResponse.json({
            success: true,
            transcript: fullText,
            source
        });

    } catch (error) {
        console.error('Fatal Transcript Error:', error);
        return NextResponse.json(
            { error: 'Failed to fetch transcript', details: error.message },
            { status: 500 }
        );
    }
}

function extractTextFromSupadata(content) {
    if (!content) return "";
    if (typeof content === 'string') return content;
    if (Array.isArray(content)) {
        return content.map(item => {
            if (typeof item === 'string') return item;
            return item.text || item.content || JSON.stringify(item);
        }).join(' ');
    }
    if (typeof content === 'object') {
        return content.text || content.content || JSON.stringify(content);
    }
    return String(content);
}
