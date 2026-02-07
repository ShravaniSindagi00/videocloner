import axios from 'axios';

const getApiKey = () => process.env.SCRAPECREATORS_API_KEY;

// Simple in-memory cache to store metrics from the page fetch
const metricsCache = new Map();

/**
 * Fetch basic TikTok profile stats (followers, video count).
 */
export async function fetchTikTokProfileStats(handle) {
  const API_KEY = getApiKey();
  if (!API_KEY) throw new Error('Missing SCRAPECREATORS_API_KEY');

  const url = `https://api.scrapecreators.com/v1/tiktok/profile?handle=${handle}`;
  const response = await axios.get(url, {
    headers: { 'x-api-key': API_KEY }
  });

  const data = response.data || {};
  
  // Handle different response structures (userInfo or root-level user)
  const user = data.userInfo?.user || data.userInfo || data.user || data.data?.userInfo;
  const stats = data.userInfo?.stats || data.stats || {};

  if (!user) {
    // Fallback: Try searching if direct handle lookup failed
    try {
        console.log(`[tiktok] Handle '${handle}' not found, trying search...`);
        const foundHandle = await resolveHandleViaSearch(handle, API_KEY);
        if (foundHandle) {
             console.log(`[tiktok] Found match via search: ${foundHandle}`);
             return fetchTikTokProfileStats(foundHandle);
        }
    } catch (searchErr) {
        console.error('[tiktok] Search fallback failed:', searchErr.message);
    }

    throw new Error(`TikTok profile for ${handle} not found (missing user object)`);
  }

  return {
    viewCount: Number(stats.heartCount || stats.heart || 0), 
    subscriberCount: Number(stats.followerCount || 0),
    videoCount: Number(stats.videoCount || 0),
  };
}

/**
 * Fetch a page of TikTok videos.
 */
export async function fetchTikTokVideosPage(handle, cursor) {
  const API_KEY = getApiKey();
  if (!API_KEY) throw new Error('Missing SCRAPECREATORS_API_KEY');

  // Using v3 as it seems more robust in the current codebase
  const maxCursor = cursor || '0';
  const url = `https://api.scrapecreators.com/v3/tiktok/profile/videos?handle=${handle}&max_cursor=${maxCursor}`;
  
  let response;
  try {
      response = await axios.get(url, { headers: { 'x-api-key': API_KEY } });
  } catch (err) {
      // If 404 or empty/bad response, try search fallback
      console.log(`[tiktok] Video fetch failed for '${handle}', trying search fallback...`);
      const resolvedHandle = await resolveHandleViaSearch(handle, API_KEY);
      if (resolvedHandle && resolvedHandle !== handle) {
          console.log(`[tiktok] Retry video fetch with resolved handle: ${resolvedHandle}`);
          const newUrl = `https://api.scrapecreators.com/v3/tiktok/profile/videos?handle=${resolvedHandle}&max_cursor=${maxCursor}`;
          response = await axios.get(newUrl, { headers: { 'x-api-key': apiKey } });
      } else {
          throw err;
      }
  }

  const items = response.data?.aweme_list || [];
  const paging = response.data?.paging || response.data;
  const videos = items.map(v => {
    const video = mapTikTokVideo(v, v.aweme_id);
    if (video) {
        metricsCache.set(video.id, video);
    }
    return video;
  }).filter(Boolean);

  return {
    videos,
    nextPageToken: (paging?.has_more || paging?.more_available) ? (paging.max_cursor || paging.cursor || null) : null,
  };
}

/**
 * Fetch metrics for a list of TikTok video IDs.
 */
export async function fetchTikTokVideosMetrics(videoIds = []) {
  if (!videoIds.length) return [];
  
  const results = [];
  for (const id of videoIds) {
    if (metricsCache.has(id)) {
      results.push(metricsCache.get(id));
    }
    // TikTok bulk metrics might not be available, so we rely on the page fetch cache
  }
  return results;
}

/**
 * Helper to map TikTok API response structures.
 */
function mapTikTokVideo(v, videoId) {
  if (!v) return null;

  // helper to find best url
  const findBestUrl = (list) => {
    if (!list || !list.length) return null;
    return list.find(u => {
        const lower = u.toLowerCase();
        return lower.includes('.jpeg') || lower.includes('.jpg') || lower.includes('.png') || lower.includes('.webp');
    }) || list[0];
  };

  const thumbnail = findBestUrl(v.video?.cover?.url_list)
    || findBestUrl(v.video?.origin_cover?.url_list)
    || findBestUrl(v.video?.dynamic_cover?.url_list)
    || '';

  const publishedAt = v.create_time
    ? new Date(v.create_time * 1000).toISOString()
    : new Date().toISOString();

  const statistics = v.statistics || {};

  return {
    id: v.aweme_id || videoId,
    publishedAt,
    title: v.desc || 'TikTok Video',
    description: v.desc || '',
    thumbnailUrl: thumbnail,
    views: Number(statistics.play_count || 0),
    likes: Number(statistics.digg_count || 0),
    comments: Number(statistics.comment_count || 0),
  };
}

/**
 * Hot load single video content.
 */
export async function fetchTikTokVideoContent(videoId) {
    // If not in cache, we might need a specific endpoint. 
    // ScrapCreators often has v1/tiktok/video?id=...
    if (metricsCache.has(videoId)) return metricsCache.get(videoId);
    
    // For now, return null or implement the specific endpoint if known
    return null; 
}

/**
 * Helper to resolve text to handle via search
 */
async function resolveHandleViaSearch(query, apiKey) {
    try {
        const searchUrl = `https://api.scrapecreators.com/v1/tiktok/search?query=${encodeURIComponent(query)}`;
        const searchRes = await axios.get(searchUrl, { headers: { 'x-api-key': apiKey } });
        const firstMatch = searchRes.data?.user_list?.[0]?.user_info;
        
        if (firstMatch && firstMatch.unique_id) {
             return firstMatch.unique_id;
        }
    } catch (searchErr) {
        console.error('[tiktok] Search fallback failed:', searchErr.message);
    }
    return null;
}
