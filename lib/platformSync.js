import {
  fetchYouTubeChannelStats,
  fetchYouTubeVideoPage,
  fetchYouTubeVideoMetrics,
  fetchYouTubeVideoContent,
} from '../lib/providers/youtubeProvider.js';
import {
  fetchInstagramProfileStats,
  fetchInstagramReelsPage,
  fetchInstagramReelsMetrics,
  fetchInstagramVideoContent,
} from '../lib/providers/instagramProvider.js';

export async function fetchCreatorStats(platform, creatorId) {
  switch (platform) {
    case 'youtube':
      return fetchYouTubeChannelStats(creatorId);

    case 'instagram':
      return fetchInstagramProfileStats(creatorId);

    case 'tiktok':
      throw new Error(`${platform} stats sync not implemented yet`);

    default:
      throw new Error(`Unsupported platform: ${platform}`);
  }
}

export async function fetchCreatorVideoPage(platform, creatorId, pageToken) {
  switch (platform) {
    case 'youtube':
      return fetchYouTubeVideoPage(creatorId, pageToken);

    case 'instagram':
      return fetchInstagramReelsPage(creatorId, pageToken);

    case 'tiktok':
      throw new Error(`${platform} video sync not implemented yet`);

    default:
      throw new Error(`Unsupported platform: ${platform}`);
  }
}

export async function fetchVideoMetrics(platform, videoIds) {
  switch (platform) {
    case 'youtube':
      return fetchYouTubeVideoMetrics(videoIds);

    case 'instagram':
      return fetchInstagramReelsMetrics(videoIds);

    case 'tiktok':
      throw new Error(`${platform} metrics sync not implemented yet`);

    default:
      throw new Error(`Unsupported platform: ${platform}`);
  }
}

// ✅ NEW: fetch single video content (title/desc/thumb)
export async function fetchVideoContent(platform, videoId) {
  switch (platform) {
    case 'youtube':
      return fetchYouTubeVideoContent(videoId);

    case 'instagram':
      return fetchInstagramVideoContent(videoId);

    case 'tiktok':
      throw new Error(`${platform} content fetch not implemented yet`);

    default:
      throw new Error(`Unsupported platform: ${platform}`);
  }
}
