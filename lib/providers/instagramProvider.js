import axios from 'axios';

const API_KEY = process.env.SCRAPECREATORS_API_KEY;

// Simple in-memory cache to store metrics from the page fetch
const metricsCache = new Map();

/**
 * Fetch basic Instagram profile stats (followers, video count).
 */
export async function fetchInstagramProfileStats(handle) {
  if (!API_KEY) throw new Error('Missing SCRAPECREATORS_API_KEY');

  const url = `https://api.scrapecreators.com/v1/instagram/profile?handle=${handle}`;
  const response = await axios.get(url, {
    headers: { 'x-api-key': API_KEY }
  });

  const user = response.data?.data?.user;
  if (!user) throw new Error(`Instagram profile for ${handle} not found`);

  return {
    viewCount: 0, // Instagram profile API doesn't usually provide total views
    subscriberCount: Number(user.edge_followed_by?.count || 0),
    videoCount: Number(user.edge_owner_to_timeline_media?.count || 0),
  };
}

/**
 * Fetch a page of Instagram reels.
 */
export async function fetchInstagramReelsPage(handle, cursor) {
  if (!API_KEY) throw new Error('Missing SCRAPECREATORS_API_KEY');

  const maxCursor = cursor || '';
  const url = `https://api.scrapecreators.com/v1/instagram/user/reels?handle=${handle}${maxCursor ? `&max_id=${maxCursor}` : ''}`;
  
  const response = await axios.get(url, {
    headers: { 'x-api-key': API_KEY }
  });

  const items = response.data?.items || response.data?.data || [];
  const paging = response.data?.paging_info;

  const videos = items.map(item => {
    const v = item.media;
    if (!v) return null;

    const thumbnail = v.image_versions2?.candidates?.[0]?.url
      || v.image_versions2?.additional_candidates?.first_frame?.url
      || '';

    const publishedAt = v.taken_at
      ? new Date(v.taken_at * 1000).toISOString()
      : new Date().toISOString();

    return {
      id: v.code || v.pk || '',
      publishedAt: publishedAt,
      title: v.caption?.text || 'Instagram Reel',
      description: v.caption?.text || '',
      thumbnailUrl: thumbnail,
      // Store metrics here too, although fetchVideoMetrics will be called
      views: Number(v.play_count || v.view_count || 0),
      likes: Number(v.like_count || 0),
      comments: Number(v.comment_count || 0),
    };
  }).filter(Boolean);

  // Populate cache for fetchInstagramReelsMetrics
  videos.forEach(video => {
    metricsCache.set(video.id, video);
  });

  return {
    videos,
    nextPageToken: (paging?.more_available && (paging?.max_id || paging?.max_cursor)) 
      ? (paging.max_id || paging.max_cursor) 
      : null,
  };
}

/**
 * Fetch metrics for a list of Instagram reel IDs.
 * Since ScrapCreators doesn't have a bulk metrics endpoint for reels, we fetch individually.
 * To optimize, we limit parallel requests.
 */
export async function fetchInstagramReelsMetrics(videoIds = []) {
  if (!videoIds.length) return [];
  
  const results = [];
  
  for (const id of videoIds) {
    if (metricsCache.has(id)) {
      results.push(metricsCache.get(id));
      continue;
    }

    if (!API_KEY) throw new Error('Missing SCRAPECREATORS_API_KEY');

    try {
      // Fallback to direct fetch if not in cache
      const reelUrl = `https://www.instagram.com/reel/${id}/`;
      const url = `https://api.scrapecreators.com/v1/instagram/post?url=${encodeURIComponent(reelUrl)}&trim=true`;
      
      const res = await axios.get(url, {
        headers: { 'x-api-key': API_KEY }
      });

      const v = res.data?.xdt_shortcode_media || res.data?.data || res.data?.media || res.data;
      const video = mapInstagramVideo(v, id);
      
      if (video) {
        results.push(video);
        metricsCache.set(id, video);
      }
    } catch (err) {
      console.error(`Error fetching Instagram metrics for ${id}:`, err.message);
    }
  }

  return results;
}

/**
 * Helper to map different Instagram API response structures to our internal format.
 */
function mapInstagramVideo(v, videoId) {
  if (!v || v.status === 'fail') return null;

  // Handles both old 'media' structure and new 'xdt_shortcode_media'
  const title = v.edge_media_to_caption?.edges?.[0]?.node?.text
    || v.caption?.text 
    || 'Instagram Reel';

  const thumbnail = v.display_url
    || v.thumbnail_src
    || v.image_versions2?.candidates?.[0]?.url
    || v.image_versions2?.additional_candidates?.first_frame?.url
    || '';

  const views = Number(v.video_play_count || v.play_count || v.view_count || 0);
  const likes = Number(v.edge_media_preview_like?.count || v.like_count || 0);
  const comments = Number(v.edge_media_to_parent_comment?.count || v.comment_count || 0);
  
  const timestamp = v.taken_at_timestamp || v.taken_at;
  const publishedAt = timestamp ? new Date(Number(timestamp) * 1000).toISOString() : null;

  return {
    id: v.shortcode || v.code || v.pk || videoId,
    publishedAt,
    title,
    description: title,
    thumbnailUrl: thumbnail,
    views,
    likes,
    comments,
  };
}

export async function fetchInstagramVideoContent(videoId) {
  if (!API_KEY) throw new Error('Missing SCRAPECREATORS_API_KEY');

  const reelUrl = `https://www.instagram.com/reel/${videoId}/`;
  const url = `https://api.scrapecreators.com/v1/instagram/post?url=${encodeURIComponent(reelUrl)}&trim=true`;

  try {
    const res = await axios.get(url, {
      headers: { 'x-api-key': API_KEY }
    });

    const v = res.data?.xdt_shortcode_media || res.data?.data || res.data?.media || res.data;
    const mapped = mapInstagramVideo(v, videoId);
    
    if (mapped) {
      // Also update metrics cache
      metricsCache.set(videoId, mapped);
    }
    
    return mapped;
  } catch (err) {
    if (err.response?.status === 404) {
      return null;
    }
    console.error(`[igProvider] [post] Error for ${videoId}:`, err.message);
    throw err;
  }
}
