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
        authorAvatar: v.author?.avatar_medium?.url_list?.[0] || v.author?.avatar_thumb?.url_list?.[0] || ''
      };
    });

    return Response.json(videos);
  } catch (error) {
    console.error("TikTok API error:", error);
    return Response.json({ error: error.message }, { status: 500 });
  }
}

