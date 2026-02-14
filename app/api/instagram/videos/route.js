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

        // Clean handle (remove @)
        const cleanHandle = handle.replace('@', '');

        const url = `https://api.scrapecreators.com/v1/instagram/user/reels/simple?handle=${cleanHandle}`;
        
        console.log('[API] Fetching Instagram Reels from:', url);

        const response = await fetch(url, {
            headers: { 'x-api-key': API_KEY }
        });

        if (!response.ok) {
            const errorText = await response.text();
            console.error('[API] ScrapeCreators error:', {
                status: response.status,
                body: errorText
            });
            return NextResponse.json(
                { error: errorText },
                { status: response.status }
            );
        }

        const data = await response.json();
        
        // Transform data to match our schema
        // ScrapeCreators returns an array of video objects
        if (!Array.isArray(data)) {
             console.warn('[API] Unexpected Instagram response format (not array):', data);
             return NextResponse.json([]); // Return empty array to be safe
        }

        const videos = data.map(item => ({
             id: item.media?.code || item.id,
             title: item.media?.caption?.text || 'Instagram Reel',
             thumbnail: item.media?.image_versions2?.candidates?.[0]?.url || '',
             views: item.media?.play_count || 0,
             likes: item.media?.like_count || 0,
             comments: item.media?.comment_count || 0,
             duration: item.media?.video_duration ? `PT${item.media.video_duration}S` : 'PT15S',
             videoUrl: `https://www.instagram.com/reel/${item.media?.code}/`,
             publishedAt: item.media?.taken_at ? new Date(item.media.taken_at * 1000).toISOString() : new Date().toISOString(),
             platform: 'instagram'
        }));

        console.log(`[API] Fetched ${videos.length} Instagram videos`);

        return NextResponse.json(videos);

    } catch (error) {
        console.error('[API] Fatal error:', error);
        return NextResponse.json(
            { error: error.message },
            { status: 500 }
        );
    }
}
