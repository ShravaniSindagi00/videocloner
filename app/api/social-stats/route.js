import { NextResponse } from 'next/server';

const API_KEY = process.env.SCRAPECREATORS_API_KEY;

export async function GET(req) {
    try {
        const { searchParams } = new URL(req.url);
        const handle = searchParams.get('handle');
        const platform = searchParams.get('platform'); // 'instagram', 'tiktok', or 'youtube'

        console.log('🔍 [API] Incoming request:', { handle, platform });

        if (!handle || !platform) {
            console.error('❌ [API] Missing parameters:', { handle, platform });
            return NextResponse.json(
                { error: 'Handle and platform are required' },
                { status: 400 }
            );
        }

        let url;
        if (platform === 'instagram') {
            url = `https://api.scrapecreators.com/v1/instagram/profile?handle=${handle}`;
        } else if (platform === 'tiktok') {
            url = `https://api.scrapecreators.com/v1/tiktok/profile?handle=${handle}`;
        } else if (platform === 'youtube') {
            if (handle.startsWith('UC')) {
                url = `https://api.scrapecreators.com/v1/youtube/channel?channelId=${handle}`;
                console.log('📺 [API] Using YouTube ID:', handle);
            } else {
                url = `https://api.scrapecreators.com/v1/youtube/channel?handle=${handle}`;
                console.log('📺 [API] Using YouTube Handle:', handle);
            }
        } else {
            console.error('❌ [API] Invalid platform:', platform);
            return NextResponse.json(
                { error: 'Invalid platform. Use instagram, tiktok, or youtube' },
                { status: 400 }
            );
        }

        console.log('🌐 [API] Fetching from:', url);
        console.log('🔑 [API] API Key present:', !!API_KEY);
        console.log('🔑 [API] API Key (first 5 chars):', API_KEY ? API_KEY.substring(0, 5) + '...' : 'MISSING');
        console.log('🔑 [API] API Key length:', API_KEY ? API_KEY.length : 0);

        const response = await fetch(url, {
            headers: { 'x-api-key': API_KEY }
        });

        console.log('📡 [API] Response status:', response.status);
        console.log('📡 [API] Response headers:', Object.fromEntries(response.headers.entries()));

        if (!response.ok) {
            const errorText = await response.text();
            console.error('❌ [API] ScrapeCreators error:', {
                status: response.status,
                statusText: response.statusText,
                body: errorText
            });
            // Return the same status as the upstream API
            return NextResponse.json(
                { success: false, error: `Upstream API error: ${response.status}`, details: errorText },
                { status: response.status }
            );
        }

        const data = await response.json();
        console.log('✅ [API] Raw data received:', JSON.stringify(data, null, 2));

        // Format the response
        const stats = formatStats(data, platform);
        console.log('✅ [API] Formatted stats:', stats);

        return NextResponse.json({ success: true, stats, raw: data });
    } catch (error) {
        console.error('💥 [API] Fatal error:', error);
        return NextResponse.json(
            { success: false, error: error.message },
            { status: 500 }
        );
    }
}

function formatStats(data, platform) {
    if (platform === 'instagram') {
        // ScrapeCreators often nests data in data.user or data.data.user
        const user = data.data?.user || data.user || data;

        return {
            platform: 'instagram',
            username: user.username,
            displayName: user.full_name,
            avatar: user.profile_pic_url_hd || user.profile_pic_url,
            followers: user.edge_followed_by?.count || user.follower_count || 0,
            following: user.edge_follow?.count || user.following_count || 0,
            posts: user.edge_owner_to_timeline_media?.count || user.media_count || 0,
            bio: user.biography,
            verified: user.is_verified,
            isPrivate: user.is_private
        };
    } else if (platform === 'tiktok') {
        // Handle different response structures from ScrapeCreators
        const user = data.userInfo?.user || data.user || data;
        const stats = data.userInfo?.stats || data.stats || {};

        return {
            platform: 'tiktok',
            username: user.uniqueId || data.uniqueId,
            displayName: user.nickname || data.nickname,
            avatar: user.avatarLarger || user.avatarMedium || data.avatarLarger,
            followers: stats.followerCount || data.followerCount,
            following: stats.followingCount || data.followingCount,
            posts: stats.videoCount || data.videoCount,
            likes: stats.heartCount || stats.heart || data.heartCount,
            bio: user.signature || data.signature,
            verified: user.verified || data.verified
        };
    } else if (platform === 'youtube') {
        // Handle YouTube channel response - ScrapeCreators often puts fields at top level
        const channel = data.channel || data;
        const stats = data.statistics || data; // Try data directly if statistics is missing
        const snippet = data.snippet || data; // Try data directly if snippet is missing
        const avatar = data.avatar || snippet.thumbnails?.high?.url || snippet.thumbnails?.medium?.url || data.profile_pic;

        return {
            platform: 'youtube',
            username: data.customUrl || snippet.customUrl || data.handle || data.id,
            displayName: data.title || snippet.title || data.name,
            avatar: avatar,
            followers: parseInt(data.subscriberCount || stats.subscriberCount) || 0,
            posts: parseInt(data.videoCount || stats.videoCount) || 0,
            views: parseInt(data.viewCount || stats.viewCount) || 0,
            bio: data.description || snippet.description || data.bio,
            verified: data.verified || false
        };
    }

    return null;
}
