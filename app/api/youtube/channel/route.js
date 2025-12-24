

const API_KEY = process.env.YOUTUBE_API_KEY;

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const query = searchParams.get('q');

  if (!query) {
    return Response.json({ error: 'Query parameter required' }, { status: 400 });
  }



  try {
    // Search for channel
    const searchUrl = `https://www.googleapis.com/youtube/v3/search?part=snippet&type=channel&q=${encodeURIComponent(query)}&key=${API_KEY}`;
    const res = await fetch(searchUrl);

    if (res.status === 403) throw new Error('Quota exceeded or Key invalid');

    const data = await res.json();

    if (!data.items || data.items.length === 0) {
      return Response.json({ error: 'Channel not found' }, { status: 404 });
    }

    const snippet = data.items[0].snippet;
    const channelId = data.items[0].id.channelId;

    // Get channel statistics
    const statsUrl = `https://www.googleapis.com/youtube/v3/channels?part=statistics&id=${channelId}&key=${API_KEY}`;
    const statsRes = await fetch(statsUrl);
    const statsData = await statsRes.json();

    const stats = statsData.items[0].statistics;

    return Response.json({
      id: channelId,
      name: snippet.title,
      handle: query,
      avatar: snippet.thumbnails.high.url,
      subscriberCount: stats.subscriberCount,
      platform: 'youtube'
    });
  } catch (error) {

    return Response.json({ error: error.message }, { status: 500 });
  }
}

