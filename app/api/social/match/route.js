import { NextResponse } from 'next/server';
import axios from 'axios';
import { SemanticMatcher } from '@/lib/semantic-matcher';

const SCRAPECREATORS_API_KEY = process.env.SCRAPECREATORS_API_KEY;
const SUPADATA_API_KEY = process.env.SUPADATA_API_KEY;

export async function POST(req) {
    try {
        const {
            sourceTranscript,
            sourcePublishedAt,
            targetPlatform,
            targetHandle,
            dateWindowDays = 1  // ±1 day by default
        } = await req.json();

        console.log('[Match API V2] Request:', { targetPlatform, targetHandle, dateWindowDays });
        console.log('[Match API V2] Source published:', sourcePublishedAt);

        if (!sourceTranscript || !targetPlatform || !targetHandle) {
            return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
        }

        // Step 1: Fetch more videos (20) for better date coverage
        console.log('[Match API V2] Fetching 20 recent videos from ScrapeCreators...');
        const allCandidates = await fetchRecentVideos(targetPlatform, targetHandle, 20);
        console.log(`[Match API V2] Fetched ${allCandidates.length} total videos`);

        // Step 2: Date filtering (±1 day)
        let candidates = allCandidates;
        let filteredCount = 0;

        if (sourcePublishedAt) {
            const sourceDate = new Date(sourcePublishedAt);
            const windowMs = dateWindowDays * 24 * 60 * 60 * 1000;

            candidates = allCandidates.filter(v => {
                if (!v.publishedAt) return false;
                const candidateDate = new Date(v.publishedAt);
                const diff = Math.abs(candidateDate - sourceDate);
                return diff <= windowMs;
            });

            filteredCount = allCandidates.length - candidates.length;
            console.log(`[Match API V2] Date filter: ${candidates.length} within ±${dateWindowDays} day(s), ${filteredCount} filtered out`);
        }

        if (candidates.length === 0) {
            console.log('[Match API V2] No candidates after date filter');
            return NextResponse.json({
                matches: [],
                message: 'No videos found within the date window',
                candidatesScanned: 0,
                candidatesFiltered: filteredCount
            });
        }

        // Step 3: For each candidate, fetch transcript and compare semantically
        const results = [];
        for (const video of candidates) {
            console.log(`[Match API V2] Processing: ${video.id} (${video.publishedAt})`);
            try {
                const transcript = await fetchTranscript(video.videoUrl || video.url, targetPlatform);
                console.log(`[Match API V2] Transcript length: ${transcript?.length || 0} chars`);

                if (transcript && transcript.length > 50) {
                    // Use Semantic Matching
                    const matchResult = await SemanticMatcher.compare(sourceTranscript, transcript, 0.6);
                    const pacing = calculatePacing(transcript, parseDurationToSeconds(video.duration));

                    results.push({
                        video: {
                            id: video.id,
                            title: video.title,
                            thumbnail: video.thumbnail,
                            views: video.views,
                            likes: video.likes,
                            platform: targetPlatform,
                            url: video.videoUrl || video.url,
                            publishedAt: video.publishedAt
                        },
                        similarityScore: matchResult.score,
                        matchReason: matchResult.isMatch
                            ? `Published same day, ${matchResult.score}% semantic match`
                            : `Low semantic match (${matchResult.score}%)`,
                        pacing: pacing,
                        transcriptSnippet: transcript.substring(0, 200) + '...'
                    });
                    console.log(`[Match API V2] Semantic similarity: ${matchResult.score}%`);
                }
            } catch (e) {
                console.warn(`[Match API V2] Error processing ${video.id}:`, e.message);
            }
        }

        // Sort by similarity (highest first)
        results.sort((a, b) => b.similarityScore - a.similarityScore);

        console.log(`[Match API V2] Returning ${results.length} results`);
        return NextResponse.json({
            matches: results,
            candidatesScanned: candidates.length,
            candidatesFiltered: filteredCount
        });

    } catch (error) {
        console.error('[Match API V2] Fatal error:', error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}

async function fetchRecentVideos(platform, handle, limit) {
    let url = '';
    if (platform === 'instagram') {
        url = `https://api.scrapecreators.com/v1/instagram/user/reels/simple?handle=${handle}`;
    } else if (platform === 'tiktok') {
        url = `https://api.scrapecreators.com/v3/tiktok/profile/videos?handle=${handle}`;
    } else {
        throw new Error('Unsupported platform');
    }

    console.log('[Match API V2] ScrapeCreators URL:', url);

    const { data } = await axios.get(url, {
        headers: { 'x-api-key': SCRAPECREATORS_API_KEY },
        timeout: 15000
    });

    let videos = [];
    if (platform === 'instagram' && Array.isArray(data)) {
        videos = data.slice(0, limit).map(item => ({
            id: item.media?.code || item.id,
            title: item.media?.caption?.text || 'Instagram Reel',
            thumbnail: item.media?.image_versions2?.candidates?.[0]?.url || '',
            views: item.media?.play_count || 0,
            likes: item.media?.like_count || 0,
            duration: `PT${item.media?.video_duration || 15}S`,
            videoUrl: `https://www.instagram.com/reel/${item.media?.code}/`,
            publishedAt: item.media?.taken_at ? new Date(item.media.taken_at * 1000).toISOString() : null
        }));
    } else if (platform === 'tiktok' && data.aweme_list) {
        videos = data.aweme_list.slice(0, limit).map(v => ({
            id: v.aweme_id,
            title: v.desc || 'TikTok Video',
            thumbnail: v.video?.cover?.url_list?.[0] || '',
            views: v.statistics?.play_count || 0,
            likes: v.statistics?.digg_count || 0,
            duration: `PT${v.video?.duration || 15}S`,
            videoUrl: `https://www.tiktok.com/@${handle}/video/${v.aweme_id}`,
            publishedAt: v.create_time ? new Date(v.create_time * 1000).toISOString() : null
        }));
    }

    return videos;
}

async function fetchTranscript(videoUrl, platform) {
    console.log(`[Match API V2] Fetching transcript for: ${videoUrl}`);

    const { data: initialData } = await axios.get('https://api.supadata.ai/v1/transcript', {
        params: { url: videoUrl, text: true, mode: 'auto' },
        headers: { 'x-api-key': SUPADATA_API_KEY },
        timeout: 10000
    });

    // Handle async job
    if (initialData.jobId) {
        console.log(`[Match API V2] Job ID: ${initialData.jobId}. Polling...`);
        return await pollSupadataJob(initialData.jobId);
    }

    return initialData.content || '';
}

async function pollSupadataJob(jobId) {
    const POLL_INTERVAL = 2000;
    const MAX_ATTEMPTS = 25;

    for (let i = 0; i < MAX_ATTEMPTS; i++) {
        await new Promise(r => setTimeout(r, POLL_INTERVAL));
        try {
            const { data } = await axios.get(`https://api.supadata.ai/v1/transcript/${jobId}`, {
                headers: { 'x-api-key': SUPADATA_API_KEY }
            });
            console.log(`[Match API V2] Poll #${i + 1}: ${data.status}`);
            if (data.status === 'completed') return data.content || '';
            if (data.status === 'failed') throw new Error(data.error || 'Job failed');
        } catch (e) {
            console.warn('[Match API V2] Poll error:', e.message);
        }
    }
    throw new Error('Transcript timeout');
}

function parseDurationToSeconds(isoDuration) {
    if (!isoDuration) return 30;
    const match = isoDuration.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
    if (!match) return 30;
    return (parseInt(match[1] || 0) * 3600) + (parseInt(match[2] || 0) * 60) + parseInt(match[3] || 0);
}

function calculatePacing(text, durationSeconds) {
    if (!text || !durationSeconds) return 0;
    const wordCount = text.split(/\s+/).length;
    const minutes = durationSeconds / 60;
    return Math.round(wordCount / minutes);
}
