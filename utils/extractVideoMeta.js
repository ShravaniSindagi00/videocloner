export const extractVideoMeta = text => {
  const stripQuery = url => url.split('?')[0];

  // ---------- YouTube ----------
  const ytRegex =
    /(?:https?:\/\/)?(?:www\.)?(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/;

  const ytMatch = text.match(ytRegex);
  if (ytMatch) {
    return {
      platform: 'youtube',
      id: ytMatch[1],
      url: `https://www.youtube.com/watch?v=${ytMatch[1]}`,
    };
  }

  // ---------- TikTok ----------
  const ttRegex =
    /https?:\/\/(?:www\.)?tiktok\.com\/@[\w.-]+\/video\/(\d+)/;

  const ttMatch = text.match(ttRegex);
  if (ttMatch) {
    return {
      platform: 'tiktok',
      id: ttMatch[1],
      url: stripQuery(ttMatch[0]),
    };
  }

  // ---------- Instagram Reels ----------
  const igRegex =
    /https?:\/\/(?:www\.)?instagram\.com\/(?:[^\/]+\/)?reel\/([A-Za-z0-9_-]+)/;

  const igMatch = text.match(igRegex);
  if (igMatch) {
    return {
      platform: 'instagram',
      id: igMatch[1],
      url: stripQuery(igMatch[0]),
    };
  }

  return null;
};
