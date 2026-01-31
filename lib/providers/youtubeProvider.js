const API_KEY = process.env.YOUTUBE_API_KEY;

export async function fetchYouTubeChannelStats(channelId) {
  const statsUrl = `https://www.googleapis.com/youtube/v3/channels?part=statistics&id=${channelId}&key=${API_KEY}`;
  const res = await fetch(statsUrl);

  if (!res.ok) throw new Error(`YouTube stats fetch failed: ${res.status}`);

  const data = await res.json();
  const stats = data?.items?.[0]?.statistics;

  if (!stats) throw new Error('YouTube stats missing');

  return {
    viewCount: Number(stats.viewCount || 0),
    subscriberCount: Number(stats.subscriberCount || 0),
    videoCount: Number(stats.videoCount || 0),
  };
}

export async function fetchYouTubeVideoPage(channelId, pageToken) {
  const url =
    `https://www.googleapis.com/youtube/v3/search?part=snippet&type=video` +
    `&channelId=${channelId}` +
    `&maxResults=50` +
    `&order=date` +
    (pageToken ? `&pageToken=${pageToken}` : '') +
    `&key=${API_KEY}`;

  const res = await fetch(url);
  if (!res.ok) throw new Error(`YouTube search fetch failed: ${res.status}`);

  const data = await res.json();

  const items = data.items || [];
  const videos = items
    .map((it) => ({
      id: it?.id?.videoId,
      publishedAt: it?.snippet?.publishedAt || null,
      title: it?.snippet?.title || null,
      description: it?.snippet?.description || null,
      thumbnailUrl:
        it?.snippet?.thumbnails?.high?.url ||
        it?.snippet?.thumbnails?.default?.url ||
        null,
    }))
    .filter((v) => v.id);

  return {
    videos,
    nextPageToken: data.nextPageToken || null,
  };
}

export async function fetchYouTubeVideoMetrics(videoIds = []) {
  if (!videoIds.length) return [];

  const chunks = [];
  for (let i = 0; i < videoIds.length; i += 50) chunks.push(videoIds.slice(i, i + 50));

  const results = [];

  for (const chunk of chunks) {
    const url =
      `https://www.googleapis.com/youtube/v3/videos?part=statistics,snippet` +
      `&id=${chunk.join(',')}` +
      `&key=${API_KEY}`;

    const res = await fetch(url);
    if (!res.ok) throw new Error(`YouTube videos fetch failed: ${res.status}`);

    const data = await res.json();
    const items = data.items || [];

    for (const it of items) {
      results.push({
        id: it.id,
        publishedAt: it?.snippet?.publishedAt || null,
        title: it?.snippet?.title || null,
        description: it?.snippet?.description || null,
        thumbnailUrl:
          it?.snippet?.thumbnails?.high?.url ||
          it?.snippet?.thumbnails?.default?.url ||
          null,
        views: Number(it?.statistics?.viewCount || 0),
        likes: Number(it?.statistics?.likeCount || 0),
        comments: Number(it?.statistics?.commentCount || 0),
      });
    }
  }

  return results;
}

export async function fetchYouTubeVideoContent(videoId) {
  const apiKey = process.env.YOUTUBE_API_KEY;
  if (!apiKey) throw new Error('Missing YOUTUBE_API_KEY');

  const url =
    `https://www.googleapis.com/youtube/v3/videos` +
    `?part=snippet&id=${encodeURIComponent(videoId)}&key=${apiKey}`;

  const res = await fetch(url);
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`YouTube content fetch failed: ${text}`);
  }

  const json = await res.json();
  const item = json?.items?.[0];

  if (!item) return null;

  const snippet = item.snippet || {};
  const thumb =
    snippet?.thumbnails?.maxres?.url ||
    snippet?.thumbnails?.high?.url ||
    snippet?.thumbnails?.medium?.url ||
    snippet?.thumbnails?.default?.url ||
    null;

  return {
    id: videoId,
    title: snippet?.title || null,
    description: snippet?.description || null,
    thumbnailUrl: thumb,
  };
}

