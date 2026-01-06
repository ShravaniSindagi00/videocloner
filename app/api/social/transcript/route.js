import { NextResponse } from 'next/server';
import { YoutubeTranscript } from 'youtube-transcript';
import axios from 'axios';

const SUPADATA_API_KEY = process.env.SUPADATA_API_KEY;
async function fetchYouTubeTranscript(videoId, duration) {
    let transcript = [];
    let source = 'none';

    const apiToken = process.env.YOUTUBE_TRANSCRIPT_API_TOKEN;
    if (apiToken) {
        try {
            const response = await fetch('https://www.youtube-transcript.io/api/transcripts', {
                method: 'POST',
                headers: {
                    'Authorization': `Basic ${apiToken}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ ids: [videoId] })
            });

            if (response.ok) {
                const data = await response.json();
                let segments = [];
                if (Array.isArray(data) && data.length > 0) {
                    segments = data[0].tracks?.[0]?.transcript || data[0].transcript || data[0];
                }

                if (Array.isArray(segments) && segments.length > 0) {
                    transcript = segments.map(s => ({
                        text: s.text || s,
                        offset: parseFloat(s.offset || s.start || 0),
                        duration: parseFloat(s.duration || s.dur || 0)
                    }));
                    source = 'youtube-transcript-io';
                }
            }
        } catch (e) {
            console.warn('[BlueprintEngine] YT API error:', e.message);
        }
    }

    if (transcript.length === 0) {
        try {
            const items = await YoutubeTranscript.fetchTranscript(videoId);
            transcript = items.map(i => ({
                text: i.text,
                offset: i.offset / 1000,
                duration: i.duration / 1000
            }));
            source = 'youtube-transcript-npm';
        } catch (e) {
            console.warn('[BlueprintEngine] YT NPM error:', e.message);
        }
    }

    return { transcript, source };
}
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
                const items = await fetchYouTubeTranscript(id);
                console.log(items, id, "Youtube Transcript Data");
                fullText = items.transcript.map(item => item.text).join(' ');
                console.log(fullText, "Full Text");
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
