

const API_KEY = process.env.SCRAPECREATORS_API_KEY;

export async function GET(request, { params }) {
  const { username } = await params;
  const { searchParams } = new URL(request.url);
  
  // Use explicit handle if provided (e.g. from DB), otherwise fallback to the URL param
  const queryHandle = searchParams.get('handle');
  const targetHandle = queryHandle || username;

  if (!targetHandle) {
    return Response.json({ error: 'Username/Handle required' }, { status: 400 });
  }

  try {
    const response = await fetch(
      `https://api.scrapecreators.com/v1/tiktok/profile?handle=${targetHandle}`,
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

    // Map profile data to expected creator format
    // Follow same logic as social-stats/route.js
    const user = data.userInfo?.user || data.user || data.data?.userInfo || data;
    const stats = data.userInfo?.stats || data.stats || {};

    if (!user || (!user.uniqueId && !user.id)) {
        return Response.json({ error: 'Profile not found' }, { status: 404 });
    }

    const profile = {
        id: user.uid || user.id || user.uniqueId || '',
        title: user.nickname || targetHandle,
        thumbnail: user.avatarLarger || user.avatarMedium || user.avatarThumb || '',
        publishedAt: new Date().toISOString(),
        views: parseInt(stats.heartCount || stats.heart || 0),
        likes: parseInt(stats.heartCount || stats.heart || 0),
        comments: 0,
        duration: 'PT0S',
        creatorId: user.uid || user.id || user.uniqueId || '',
        platform: 'tiktok',
        channelTitle: user.nickname || targetHandle,
        description: user.signature || '',
        authorFollowers: parseInt(stats.followerCount || 0),
        authorAvatar: user.avatarMedium || user.avatarThumb || '',
        videoUrl: `https://www.tiktok.com/@${user.uniqueId || user.unique_id}`,
        authorHandle: user.uniqueId || user.unique_id || targetHandle
    };

    // Return as array to maintain compatibility with existing frontend expectations
    return Response.json([profile]);
  } catch (error) {
    console.error("TikTok API error:", error);

    return Response.json({ error: error.message }, { status: 500 });
  }
}
