import { NextResponse } from 'next/server';

export async function GET(request) {
    const { searchParams } = new URL(request.url);
    const query = searchParams.get('q');
    const order = searchParams.get('order') || 'relevance'; // relevance, viewCount, date, videoCount

    if (!query) {
        return NextResponse.json({ error: 'Query parameter is required' }, { status: 400 });
    }

    const apiKey = process.env.YOUTUBE_API_KEY;
    if (!apiKey) {
        return NextResponse.json({ error: 'YouTube API key is not configured' }, { status: 500 });
    }

    try {
        // 1. Search for channels
        const searchUrl = `https://www.googleapis.com/youtube/v3/search?part=snippet&type=channel&q=${encodeURIComponent(query)}&order=${order}&maxResults=12&key=${apiKey}`;
        const searchRes = await fetch(searchUrl);

        if (!searchRes.ok) {
            const error = await searchRes.json();
            console.error('YouTube Search API Error:', error);
            throw new Error(error.error?.message || 'Failed to search channels');
        }

        const searchData = await searchRes.json();

        if (!searchData.items || searchData.items.length === 0) {
            return NextResponse.json({ channels: [] });
        }

        // 2. Get detailed stats for each channel (subscribers, views, etc.)
        const channelIds = searchData.items.map(item => item.snippet.channelId).join(',');
        const statsUrl = `https://www.googleapis.com/youtube/v3/channels?part=snippet,statistics,brandingSettings&id=${channelIds}&key=${apiKey}`;
        const statsRes = await fetch(statsUrl);

        if (!statsRes.ok) {
            const error = await statsRes.json();
            console.error('YouTube Channels API Error:', error);
            throw new Error(error.error?.message || 'Failed to fetch channel stats');
        }

        const statsData = await statsRes.json();

        // 3. Merge data and format
        const channels = statsData.items.map(channel => {
            // Find the original search result to maintain order if needed, 
            // though statsData.items usually suffices.

            return {
                id: channel.id,
                name: channel.snippet.title,
                handle: channel.snippet.customUrl || '@' + channel.snippet.title.replace(/\s+/g, ''),
                description: channel.snippet.description,
                followers: parseInt(channel.statistics.subscriberCount || '0'),
                views: parseInt(channel.statistics.viewCount || '0'),
                videoCount: parseInt(channel.statistics.videoCount || '0'),
                avatar: channel.snippet.thumbnails.high?.url || channel.snippet.thumbnails.medium?.url || channel.snippet.thumbnails.default?.url,
                banner: channel.brandingSettings?.image?.bannerExternalUrl,
                platform: 'youtube', // Explicitly YouTube
                // Helper for outliers/topics (mocked for now as API doesn't give this directly)
                outliers: Math.floor(Math.random() * 50) + 5,
                topics: [] // Will try to extract from description or keywords in frontend or here
            };
        });

        return NextResponse.json({ channels });

    } catch (error) {
        console.error('Search Route Error:', error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
