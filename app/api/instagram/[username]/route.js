import axios from 'axios';

const API_KEY = process.env.SCRAPECREATORS_API_KEY;

export async function GET(request, { params }) {
  const { username } = await params;


  console.log('Debug Instagram Route:', { 
    username, 
    hasApiKey: !!API_KEY, 
    apiKeyLength: API_KEY?.length 
  });

  if (!username) {
    return Response.json({ error: 'Username required' }, { status: 400 });
  }
  console.log(username, 'username');
  try {
    console.log("HI")
    const { data } = await axios.get(
        'https://api.scrapecreators.com/v1/instagram/user/reels/simple?handle=mrbeast',
      {
        headers: {
          'x-api-key': API_KEY
        },
      }
    );

    // Transform the response to match expected video format
    // Adjust the mapping based on actual API response structure
    if (!data || !Array.isArray(data)) {
      return Response.json([]);
    }


    const videos = data.map(v => {
      // Extract thumbnail - adjust path based on actual API response
      const thumbnail = v.thumbnail_url || v.image_url || v.cover_url || v.media_url || '';

      // Convert timestamp to ISO string if needed
      const publishedAt = v.timestamp 
        ? (typeof v.timestamp === 'number' 
          ? new Date(v.timestamp * 1000).toISOString() 
          : new Date(v.timestamp).toISOString())
        : (v.created_at || v.published_at || new Date().toISOString());

      // Convert duration to ISO 8601 format if needed
      const duration = v.duration 
        ? (typeof v.duration === 'string' && v.duration.startsWith('PT') 
          ? v.duration 
          : `PT${v.duration}S`)
        : 'PT0S';

      return {
        id: v.id || v.shortcode || v.pk || '',
        title: "intagram" + v.caption || v.title || '',
        thumbnail: thumbnail,
        publishedAt: publishedAt,
        views: parseInt(v.view_count || v.play_count || v.views || 0),
        likes: parseInt(v.like_count || v.likes || 0),
        comments: parseInt(v.comment_count || v.comments || 0),
        duration: duration,
        creatorId: v.owner_id || v.user_id || username,
        platform: 'instagram',
        channelTitle: v.owner_username || username,
        description: v.caption || ''
      };
    });

    return Response.json(data);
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

