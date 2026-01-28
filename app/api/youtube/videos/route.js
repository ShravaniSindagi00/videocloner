const API_KEY = process.env.YOUTUBE_API_KEY;

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const channelId = searchParams.get('channelId');

  if (!channelId) {
    return Response.json({ error: 'channelId parameter required' }, { status: 400 });
  }

  try {
    // Search for videos
    const searchUrl = `https://www.googleapis.com/youtube/v3/search?part=snippet,id&channelId=${channelId}&order=date&maxResults=50&type=video&key=${API_KEY}`;
    const res = await fetch(searchUrl);
    const data = await res.json();

    if (!data.items) {
      return Response.json([]);
    }

    const videoIds = data.items.map(i => i.id.videoId).join(',');

    // Get video details
    const videosUrl = `https://www.googleapis.com/youtube/v3/videos?part=snippet,statistics,contentDetails,status&id=${videoIds}&key=${API_KEY}`;
    const statsRes = await fetch(videosUrl);
    const statsData = await statsRes.json();

    const videos = statsData.items.map(v => {
      // High Quality Thumbnail Logic
      const thumbnails = v.snippet.thumbnails || {};
      const thumb = thumbnails.maxres?.url ||
        thumbnails.standard?.url ||
        thumbnails.high?.url ||
        thumbnails.medium?.url ||
        thumbnails.default?.url;

      return {
        id: v.id,
        title: v.snippet.title,
        thumbnail: thumb,
        publishedAt: v.snippet.publishedAt,
        views: parseInt(v.statistics.viewCount || 0),
        likes: parseInt(v.statistics.likeCount || 0),
        comments: parseInt(v.statistics.commentCount || 0),
        duration: v.contentDetails.duration,
        creatorId: channelId,
        platform: 'youtube',
        channelTitle: v.snippet.channelTitle,
        description: v.snippet.description,
        embeddable: v.status?.embeddable
      };
    });

    return Response.json(videos);
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}

