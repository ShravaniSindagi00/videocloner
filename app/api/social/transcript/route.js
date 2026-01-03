import { NextResponse } from 'next/server';
import { YoutubeTranscript } from 'youtube-transcript';
import axios from 'axios';

const SUPADATA_API_KEY = process.env.SUPADATA_API_KEY;

export async function POST(req) {
    try {
        const { url, platform, videoId } = await req.json();

        if (!platform) {
            return NextResponse.json({ error: 'Platform is required' }, { status: 400 });
        }

        let fullText = '';
        let source = 'none';

        if (platform === 'youtube') {
            const id = videoId || extractYoutubeId(url);
            if (!id) throw new Error('Invalid YouTube ID');

            try {
                const items = await YoutubeTranscript.fetchTranscript(id);
                fullText = items.map(item => item.text).join(' ');
                source = 'youtube-transcript-npm';
            } catch (e) {
                console.warn('[SocialTranscript] YouTube fallback to mock');
                fullText = "Could not fetch YouTube transcript. Please enable captions.";
                source = 'mock-error';
            }
        }

        else if (platform === 'instagram') {
            if (!url) throw new Error('Instagram URL is required');
            try {
                const { data } = await axios.get(
                    `https://api.supadata.ai/v1/instagram/transcript?url=${encodeURIComponent(url)}`,
                    { headers: { 'x-api-key': SUPADATA_API_KEY || '' } }
                );
                // Supadata usually returns content or text field
                fullText = data.content || data.text || data.transcript || '';
                source = 'supadata-ig';
            } catch (e) {
                console.warn('[SocialTranscript] IG error:', e.message);
                fullText = "Instagram transcript not available via API.";
                source = 'error';
            }
        }

        else if (platform === 'tiktok') {
            if (!url) throw new Error('TikTok URL is required');
            try {
                const { data } = await axios.get(
                    `https://api.supadata.ai/v1/tiktok/transcript?url=${encodeURIComponent(url)}`,
                    { headers: { 'x-api-key': SUPADATA_API_KEY || '' } }
                );
                fullText = data.content || data.text || data.transcript || '';
                source = 'supadata-tt';
            } catch (e) {
                console.warn('[SocialTranscript] TikTok error:', e.message);
                fullText = "TikTok transcript not available via API.";
                source = 'error';
            }
        }

        return NextResponse.json({
            success: true,
            transcript: fullText,
            source,
            platform
        });

    } catch (error) {
        console.error('[SocialTranscript API] Fatal error:', error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}

function extractYoutubeId(url) {
    if (!url) return null;
    let id = url.replace('https://youtu.be/', '')
        .replace('https://www.youtube.com/watch?v=', '')
        .replace('https://www.youtube.com/shorts/', '');
    return id.split(/[?&]/)[0];
}
