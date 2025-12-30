import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';

export async function GET(request) {
    const cookieStore = await cookies();
    const accessToken = cookieStore.get('yt_access_token')?.value;

    if (!accessToken) {
        return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }

    try {
        // 1. Fetch Channel Details (Mine)
        const channelRes = await fetch('https://www.googleapis.com/youtube/v3/channels?part=snippet,statistics,contentDetails&mine=true', {
            headers: { Authorization: `Bearer ${accessToken}` }
        });
        const channelData = await channelRes.json();

        if (!channelData.items || channelData.items.length === 0) {
            return NextResponse.json({ error: 'Channel not found' }, { status: 404 });
        }

        const channel = channelData.items[0];
        const uploadsPlaylistId = channel.contentDetails.relatedPlaylists.uploads;

        // 2. Fetch Last 50 Videos (for Niche Detection & Checklists)
        const videosRes = await fetch(`https://www.googleapis.com/youtube/v3/playlistItems?part=snippet,contentDetails&playlistId=${uploadsPlaylistId}&maxResults=50`, {
            headers: { Authorization: `Bearer ${accessToken}` }
        });
        const videosData = await videosRes.json();

        // 3. Process Data for Audit
        const videos = videosData.items || [];

        // Niche Detection Logic
        const allTags = videos.flatMap(v => v.snippet.tags || []);
        const tagCounts = {};
        allTags.forEach(tag => {
            const t = tag.toLowerCase();
            tagCounts[t] = (tagCounts[t] || 0) + 1;
        });

        const sortedTags = Object.entries(tagCounts)
            .sort(([, a], [, b]) => b - a)
            .slice(0, 5)
            .map(([tag]) => tag);

        // Engagement Calculation
        const subs = parseInt(channel.statistics.subscriberCount);
        const views = parseInt(channel.statistics.viewCount);
        const videoCount = parseInt(channel.statistics.videoCount);
        const avgViews = videoCount > 0 ? (views / videoCount) : 0;

        // Simple Grading (Mock Logic for MVP structure)
        // Real logic would check engagement rate per video
        let score = 50;
        if (avgViews > subs * 0.1) score += 20; // Good view ratio
        if (videoCount > 10) score += 10;
        if (subs > 1000) score += 10;
        if (channel.snippet.description.length > 200) score += 10;

        return NextResponse.json({
            channel: {
                title: channel.snippet.title,
                thumbnail: channel.snippet.thumbnails.default.url,
                stats: channel.statistics
            },
            niche: {
                primary: sortedTags[0] || 'Uncategorized',
                secondary: sortedTags[1] || 'General',
                topTags: sortedTags
            },
            audit: {
                score: Math.min(score, 100),
                checklist: {
                    hasCustomUrl: channel.snippet.customUrl ? true : false,
                    descLength: channel.snippet.description.length,
                    videoCount: videoCount,
                    avgTitleLength: Math.round(videos.reduce((acc, v) => acc + v.snippet.title.length, 0) / (videos.length || 1))
                }
            },
            videos: videos.map(v => ({
                id: v.id,
                contentDetails: v.contentDetails, // Pass through contentDetails for duration
                snippet: {
                    title: v.snippet.title,
                    thumbnails: v.snippet.thumbnails,
                    publishedAt: v.snippet.publishedAt,
                    resourceId: v.snippet.resourceId,
                    videoOwnerChannelTitle: v.snippet.videoOwnerChannelTitle,
                    videoOwnerChannelId: v.snippet.videoOwnerChannelId
                },
                tags: v.snippet.tags || []
            }))
        });

    } catch (error) {
        console.error('Audit API Error:', error);
        return NextResponse.json({ error: 'Failed to fetch audit data' }, { status: 500 });
    }
}
