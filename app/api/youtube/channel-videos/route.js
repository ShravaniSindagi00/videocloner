import { NextResponse } from 'next/server';

export async function GET(request) {
    const { searchParams } = new URL(request.url);
    const channelId = searchParams.get('channelId');
    const maxResults = searchParams.get('maxResults') || '5';

    if (!channelId) {
        return NextResponse.json({ success: false, error: 'Channel ID required' }, { status: 400 });
    }

    try {
        const apiKey = process.env.YOUTUBE_API_KEY;

        if (!apiKey) {
            return NextResponse.json({ success: false, error: 'YouTube API key not configured' }, { status: 500 });
        }

        // Get channel's uploads playlist ID
        const channelResponse = await fetch(
            `https://www.googleapis.com/youtube/v3/channels?part=contentDetails&id=${channelId}&key=${apiKey}`
        );

        const channelData = await channelResponse.json();

        if (!channelData.items || channelData.items.length === 0) {
            return NextResponse.json({ success: false, error: 'Channel not found' }, { status: 404 });
        }

        const uploadsPlaylistId = channelData.items[0].contentDetails.relatedPlaylists.uploads;

        // Get videos from uploads playlist
        const videosResponse = await fetch(
            `https://www.googleapis.com/youtube/v3/playlistItems?part=snippet&playlistId=${uploadsPlaylistId}&maxResults=${maxResults}&key=${apiKey}`
        );

        const videosData = await videosResponse.json();

        if (!videosData.items) {
            return NextResponse.json({ success: false, error: 'No videos found' }, { status: 404 });
        }

        // Get video statistics
        const videoIds = videosData.items.map(item => item.snippet.resourceId.videoId).join(',');
        const statsResponse = await fetch(
            `https://www.googleapis.com/youtube/v3/videos?part=statistics,status&id=${videoIds}&key=${apiKey}`
        );

        const statsData = await statsResponse.json();
        const statsMap = {};
        statsData.items?.forEach(item => {
            statsMap[item.id] = {
                ...item.statistics,
                embeddable: item.status?.embeddable
            };
        });

        const videos = videosData.items.map(item => {
            const thumbs = item.snippet.thumbnails || {};
            return {
                id: item.snippet.resourceId.videoId,
                title: item.snippet.title,
                description: item.snippet.description,
                thumbnail: thumbs.maxres?.url || thumbs.standard?.url || thumbs.high?.url || thumbs.medium?.url || thumbs.default?.url,
                publishedAt: item.snippet.publishedAt,
                viewCount: statsMap[item.snippet.resourceId.videoId]?.viewCount || '0',
                likeCount: statsMap[item.snippet.resourceId.videoId]?.likeCount || '0',
                commentCount: statsMap[item.snippet.resourceId.videoId]?.commentCount || '0',
                embeddable: statsMap[item.snippet.resourceId.videoId]?.embeddable
            };
        });

        return NextResponse.json({
            success: true,
            videos,
            channelId
        });

    } catch (error) {
        console.error('Error fetching channel videos:', error);
        return NextResponse.json({
            success: false,
            error: error.message
        }, { status: 500 });
    }
}
