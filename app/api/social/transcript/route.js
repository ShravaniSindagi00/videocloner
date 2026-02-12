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

        else if (platform === 'instagram' || platform === 'tiktok') {
            if (!url) throw new Error(`${platform} URL is required`);
            try {
                console.log(`[SocialTranscript] Fetching ${platform} transcript via Universal API for:`, url);

                // 1. Initiate Transcript Request
                const { data: initialData } = await axios.get(
                    `https://api.supadata.ai/v1/transcript`,
                    {
                        params: {
                            url: platform === "instagram" ? "https://www.instagram.com/reel/" + url : url,
                            text: true, // Request plain text directly
                            mode: 'auto', // Try native first, fallback to AI
                            lang: "en",
                        },
                        headers: { 'x-api-key': SUPADATA_API_KEY || '' }
                    }
                );

                console.log('[SocialTranscript] Initial response:', JSON.stringify(initialData, null, 2));

                // 2. Handle Immediate vs Async Response
                if (initialData.jobId) {
                    console.log(`[SocialTranscript] Job ID received: ${initialData.jobId}. Polling for results...`);

                    // Simple polling mechanism
                    const POLL_INTERVAL_MS = 2000;
                    const MAX_RETRIES = 30; // ~60 seconds max wait

                    let attempts = 0;
                    let jobComplete = false;

                    while (!jobComplete && attempts < MAX_RETRIES) {
                        await new Promise(resolve => setTimeout(resolve, POLL_INTERVAL_MS));
                        attempts++;

                        try {
                            const { data: jobData } = await axios.get(
                                `https://api.supadata.ai/v1/transcript/${initialData.jobId}`,
                                { headers: { 'x-api-key': SUPADATA_API_KEY || '' } }
                            );

                            console.log(`[SocialTranscript] Poll #${attempts} status: ${jobData.status}`);

                            if (jobData.status === 'completed') {
                                fullText = jobData.content || '';
                                source = `supadata-auto-async`;
                                jobComplete = true;
                            } else if (jobData.status === 'failed') {
                                throw new Error(jobData.error || 'Supadata job failed');
                            }
                            // If 'queued' or 'active', continue loop
                        } catch (pollErr) {
                            console.warn('[SocialTranscript] Polling error:', pollErr.message);
                            // Decide if we should break or continue. Usually continue unless network error.
                        }
                    }

                    if (!jobComplete) {
                        throw new Error('Transcript generation timed out');
                    }

                } else {
                    // Immediate result
                    fullText = initialData.content || '';
                    source = `supadata-auto-immediate`;
                }

            } catch (e) {
                console.warn(`[SocialTranscript] ${platform} error:`, e.message);
                if (e.response) {
                    console.log('[SocialTranscript] Error response data:', e.response.data);
                }
                fullText = `${platform} transcript not available or failed to generate.`;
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
