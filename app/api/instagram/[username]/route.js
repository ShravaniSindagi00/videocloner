import axios from 'axios';


const API_KEY = process.env.SCRAPECREATORS_API_KEY;

export async function GET(request, { params }) {
  const { username } = await params;

  if (!username) {
    return Response.json({ error: 'Username required' }, { status: 400 });
  }

  try {
    // Fetch reels and profile data in parallel
    const [reelsResponse, profileResponse] = await Promise.all([
      axios.get(
        `https://api.scrapecreators.com/v1/instagram/user/reels/simple?handle=${username}`,
        {
          headers: {
            'x-api-key': API_KEY
          },
        }
      ),
      axios.get(
        `https://api.scrapecreators.com/v1/instagram/profile?handle=${username}`,
        {
          headers: {
            'x-api-key': API_KEY
          }
        }
      ).catch(err => {
        console.error("Profile fetch error:", err.message);
        return { data: null };
      })
    ]);

    const data = reelsResponse.data;
    console.log(data.length, "reels Data");
    const profileData = profileResponse.data?.data?.user;

    // Transform the response to match expected video format
    if (!data || !Array.isArray(data)) {
      return Response.json([]);
    }

    const followerCount = profileData?.edge_followed_by?.count || 0;
    const avatar = profileData?.profile_pic_url || '';

    const videos = data.map(item => {
      const v = item.media;
      if (!v) return null;

      // Extract thumbnail
      const thumbnail = v.image_versions2?.candidates?.[0]?.url
        || v.image_versions2?.additional_candidates?.first_frame?.url
        || '';

      // Convert timestamp to ISO string
      const publishedAt = v.taken_at
        ? new Date(v.taken_at * 1000).toISOString()
        : new Date().toISOString();

      // Convert duration
      const duration = v.video_duration
        ? `PT${Math.round(v.video_duration)}S`
        : 'PT0S';

      return {
        id: v.code || v.pk || '',
        title: v.caption?.text || 'Instagram Reel',
        thumbnail: thumbnail,
        publishedAt: publishedAt,
        views: parseInt(v.play_count || v.view_count || 0),
        likes: parseInt(v.like_count || 0),
        comments: parseInt(v.comment_count || 0),
        duration: duration,
        creatorId: v.user?.pk || v.user?.id || '',
        platform: 'instagram',
        channelTitle: v.user?.username || username,
        description: v.caption?.text || '',
        // Injected fields
        authorFollowers: followerCount,
        videoUrl: v.video_url,
        authorAvatar: avatar
      };
    }).filter(v => v !== null);

    return Response.json(videos);
  } catch (error) {
    console.error("Instagram API error:", error);

    return Response.json({
      error: error.message,
      debug: {
        hasApiKey: !!API_KEY,
        apiKeyLength: API_KEY?.length,
        username
      }
    }, { status: 500 });
  }
}
