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
            if (items && items.length > 0) {
                transcript = items.map(i => ({
                    text: i.text,
                    offset: i.offset / 1000,
                    duration: i.duration / 1000
                }));
                source = 'youtube-transcript-npm';
            }
        } catch (e) {
            console.warn('[SocialTranscript] YT NPM error:', e.message);
        }
    }

    // Final fallback to Supadata for YouTube
    if (transcript.length === 0 && SUPADATA_API_KEY) {
        try {
            console.log(`[SocialTranscript] Falling back to Supadata for YouTube video: ${videoId}`);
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
                transcript = [{ text: extractTextFromSupadata(data.content), offset: 0, duration: 0 }];
                source = 'supadata-fallback';
            } else if (data.jobId) {
                console.log(`[SocialTranscript] Supadata Job ID received for YouTube: ${data.jobId}. Polling...`);
                const content = await pollSupadataJob(data.jobId);
                if (content) {
                    transcript = [{ text: extractTextFromSupadata(content), offset: 0, duration: 0 }];
                    source = 'supadata-fallback-async';
                }
            }
        } catch (e) {
            console.warn('[SocialTranscript] Supadata fallback failed:', e.message);
        }
    }

    return { transcript, source };
}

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
                source = items.source;
            } catch (e) {
                console.warn('[SocialTranscript] YouTube error:', e.message);
                fullText = "Could not fetch YouTube transcript. Please enable captions.";
                source = 'error';
            }
        }

        else if (platform === 'instagram' || platform === 'tiktok') {
            if (!url) throw new Error(`${platform} URL is required`);
            try {
                console.log(`[SocialTranscript] Fetching ${platform} transcript for:`, url);

                const finalUrl = formatSocialUrl(url, platform);
                console.log(`[SocialTranscript] Formatted URL:`, finalUrl);

                // 1. Initiate Transcript Request
                const { data: initialData } = await axios.get(
                    `https://api.supadata.ai/v1/transcript`,
                    {
                        params: {
                            url: finalUrl,
                            text: true, // Request plain text directly
                            mode: 'auto', // Try native first, fallback to AI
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
                                fullText = extractTextFromSupadata(jobData.content || '');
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
                    fullText = extractTextFromSupadata(initialData.content || '');
                    source = `supadata-auto-immediate`;
                }

            } catch (e) {
                const errorMsg = e.response?.data?.error || e.message;
                console.warn(`[SocialTranscript] ${platform} error:`, errorMsg);
                if (e.response) {
                    console.log('[SocialTranscript] Error response data:', e.response.data);
                }
                fullText = `${platform} transcript not available: ${errorMsg}`;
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

function formatSocialUrl(url, platform) {
    if (!url) return '';
    
    // If it's already a full URL, return it
    if (url.startsWith('http')) return url;

    // Otherwise, construct based on platform
    if (platform === 'instagram') {
        // Check if it's a shortcode or ID
        return `https://www.instagram.com/reel/${url}/`;
    }
    if (platform === 'tiktok') {
        return `https://www.tiktok.com/video/${url}`;
    }
    
    return url;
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
