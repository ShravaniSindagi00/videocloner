

const API_KEY = process.env.SCRAPECREATORS_API_KEY;

export async function GET(request, { params }) {
  const { username } = await params;

  if (!username) {
    return Response.json({ error: 'Username required' }, { status: 400 });
  }

  try {
    const response = await fetch(
      `https://api.scrapecreators.com/v3/tiktok/profile/videos?handle=${username}`,
      {
        headers: {
          'x-api-key': API_KEY
        }
      }
    );

    // Check for auth error immediately
    if (response.status === 401 || response.status === 403) {
      throw new Error('TikTok API Auth Error');
    }

    const data = await response.json();

    if (!data.success || !data.aweme_list) {
      return Response.json([]);
    }

    const videos = data.aweme_list.map(v => {
      // Get thumbnail from video cover or use avatar as fallback
      const thumbnail = v.video?.cover?.url_list?.[0]
        || v.video?.origin_cover?.url_list?.[0]
        || v.author?.avatar_thumb?.url_list?.[0]
        || '';

      // Convert Unix timestamp to ISO string
      const publishedAt = new Date(v.create_time * 1000).toISOString();

      // Convert duration from seconds to ISO 8601 duration format (PT93S)
      const duration = `PT${v.video?.duration || 0}S`;

      // Get statistics (views, likes, comments)
      const statistics = v.statistics || {};
      const views = parseInt(statistics.play_count || statistics.view_count || 0);
      const likes = parseInt(statistics.digg_count || statistics.like_count || 0);
      const comments = parseInt(statistics.comment_count || 0);

      console.log(v.author?.avatar_medium?.url_list?.[0] || v.author?.avatar_thumb?.url_list?.[0] || '');

      return {
        id: v.aweme_id,
        title: v.desc || '',
        thumbnail: thumbnail,
        publishedAt: publishedAt,
        views: views,
        likes: likes,
        comments: comments,
        duration: duration,
        creatorId: v.author_user_id || v.author?.uid || '',
        platform: 'tiktok',
        channelTitle: v.author?.nickname || username,
        description: v.desc || '',
        authorFollowers: v.author?.follower_count || 0,
        authorAvatar: v.author?.avatar_medium?.url_list?.[0] || v.author?.avatar_thumb?.url_list?.[0] || '',
        videoUrl: v.share_url || `https://www.tiktok.com/@${v.author?.unique_id}/video/${v.aweme_id}`,
        authorHandle: v.author?.unique_id || ''
      };
    });

    return Response.json(videos);
  } catch (error) {
    console.error("TikTok API error:", error);

    // Fallback to mock on auth error
    if (error.message.includes('Auth Error') || error.response?.status === 401) {
      console.log('Auth failed, falling back to mock data');
      const mockVideos = MOCK_DATA.tiktok.videos.map(v => ({
        id: `mock_tt_fallback_${Math.random().toString(36).substr(2, 5)}`,
        title: `Mock TikTok (Fallback) for ${username}`,
        thumbnail: v.video.cover.url_list[0],
        publishedAt: new Date().toISOString(),
        views: 12345,
        likes: 567,
        comments: 89,
        duration: 'PT30S',
        creatorId: 'mock_tt_user',
        platform: 'tiktok',
        channelTitle: username,
        description: v.desc,
        authorFollowers: 0,
        authorAvatar: v.author.avatar_thumb.url_list[0]
      }));
      return Response.json(mockVideos);
    }

    return Response.json({ error: error.message }, { status: 500 });
  }
}

