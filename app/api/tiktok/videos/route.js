import { NextResponse } from 'next/server';

const API_KEY = process.env.SCRAPECREATORS_API_KEY;

export async function GET(req) {
    try {
        const { searchParams } = new URL(req.url);
        const handle = searchParams.get('handle');

        if (!handle) {
            return NextResponse.json(
                { error: 'Handle is required' },
                { status: 400 }
            );
        }

        // Clean handle (remove @ if present)
        const cleanHandle = handle.replace('@', '');

        const url = `https://api.scrapecreators.com/v3/tiktok/profile/videos?handle=${cleanHandle}`;

        console.log('[API] Fetching TikTok videos from:', url);

        const response = await fetch(url, {
            headers: { 'x-api-key': API_KEY }
        });

        if (!response.ok) {
            const errorText = await response.text();
            console.error('[API] ScrapeCreators TikTok error:', {
                status: response.status,
                body: errorText
            });
            return NextResponse.json(
                { error: errorText },
                { status: response.status }
            );
        }

        const data = await response.json();

        const items = data?.aweme_list || [];

        if (!Array.isArray(items)) {
            console.warn('[API] Unexpected TikTok response format:', data);
            return NextResponse.json([]);
        }

        // Helper to find the best thumbnail URL
        const findBestUrl = (list) => {
            if (!list || !list.length) return '';
            return list.find(u => {
                const lower = u.toLowerCase();
                return lower.includes('.jpeg') || lower.includes('.jpg') || lower.includes('.png') || lower.includes('.webp');
            }) || list[0];
        };

        const videos = items.map(v => {
            const statistics = v.statistics || {};
            const thumbnail = findBestUrl(v.video?.cover?.url_list)
                || findBestUrl(v.video?.origin_cover?.url_list)
                || '';

            return {
                id: v.aweme_id || '',
                title: v.desc || 'TikTok Video',
                thumbnail,
                views: Number(statistics.play_count || 0),
                likes: Number(statistics.digg_count || 0),
                comments: Number(statistics.comment_count || 0),
                duration: v.video?.duration ? `PT${v.video.duration}S` : 'PT15S',
                videoUrl: `https://www.tiktok.com/@${cleanHandle}/video/${v.aweme_id}`,
                publishedAt: v.create_time
                    ? new Date(v.create_time * 1000).toISOString()
                    : new Date().toISOString(),
                platform: 'tiktok'
            };
        });

        console.log(`[API] Fetched ${videos.length} TikTok videos`);

        return NextResponse.json(videos);

    } catch (error) {
        console.error('[API] Fatal TikTok videos error:', error);
        return NextResponse.json(
            { error: error.message },
            { status: 500 }
        );
    }
}
