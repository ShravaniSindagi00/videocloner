import { Storage } from './storage';
import { YouTube } from './youtube';
import { Instagram } from './instagram';
import { TikTok } from './tiktok';

/**
 * Normalize a video object from any platform into a common shape.
 */
function normalizeVideo(video, platform) {
    return {
        id: video.id || '',
        title: video.title || video.desc || 'Untitled',
        thumbnail: video.thumbnail || video.thumbnailUrl || '',
        views: Number(video.views || video.viewCount || 0),
        likes: Number(video.likes || video.likeCount || 0),
        comments: Number(video.comments || video.commentCount || 0),
        publishedAt: video.publishedAt || new Date().toISOString(),
        platform,
    };
}

export async function checkForNewVideos(creatorId, platform = 'youtube', handle = '') {
    try {
        // Get last known video for this creator + platform
        const cacheKey = `sa_last_video_${creatorId}_${platform}`;
        const lastKnown = Storage.get(cacheKey, null);

        let rawVideos = [];
        const query = handle || creatorId;

        if (platform === 'youtube') {
            rawVideos = await YouTube.fetchVideos(creatorId) || [];
        } else if (platform === 'instagram') {
            rawVideos = await Instagram.fetchVideos(query) || [];
        } else if (platform === 'tiktok') {
            rawVideos = await TikTok.fetchVideosList(query) || [];
        } else {
            return { hasNew: false, newVideos: [] };
        }

        if (!rawVideos || rawVideos.length === 0) {
            return { hasNew: false, newVideos: [] };
        }

        // Normalize all videos
        const videos = rawVideos.map(v => normalizeVideo(v, platform));

        const latestVideo = videos[0];

        // Check if this is a new video
        if (!lastKnown || latestVideo.id !== lastKnown.id) {
            // Store the new latest video
            Storage.set(cacheKey, latestVideo);

            // If we had a previous video, find all new ones since last check
            if (lastKnown) {
                const newVideos = [];
                for (const video of videos) {
                    if (video.id === lastKnown.id) break;
                    newVideos.push(video);
                }
                return { hasNew: newVideos.length > 0, newVideos };
            }
        }

        return { hasNew: false, newVideos: [] };
    } catch (error) {
        console.error(`Error checking for new ${platform} videos:`, error);
        return { hasNew: false, newVideos: [], error: error.message };
    }
}

export async function pollAllChannels() {
    const creators = Storage.get('sa_creators', []);
    const alertConfig = Storage.get('sa_alerts_config', {});
    const results = [];

    for (const creator of creators) {
        // Check if alerts are enabled for this creator
        if (!alertConfig[creator.id]?.enabled) continue;

        const handle = creator.handle || creator.name || creator.id;
        const result = await checkForNewVideos(
            creator.channelId || creator.id,
            creator.platform || 'youtube',
            handle
        );

        if (result.hasNew) {
            results.push({
                creator,
                newVideos: result.newVideos
            });

            // Store activity
            storeActivity(creator, result.newVideos);
        }

        // Small delay between API calls to avoid rate limits
        await new Promise(resolve => setTimeout(resolve, 300));
    }

    return results;
}

function storeActivity(creator, videos) {
    const activity = Storage.get('sa_competitor_activity', []);

    videos.forEach(video => {
        activity.unshift({
            id: `${creator.id}_${video.id}`,
            creatorId: creator.id,
            creatorName: creator.name,
            creatorAvatar: creator.avatar,
            creatorHandle: creator.handle || creator.name,
            platform: creator.platform || video.platform || 'youtube',
            videoId: video.id,
            videoTitle: video.title,
            videoThumbnail: video.thumbnail,
            views: video.views,
            likes: video.likes,
            publishedAt: video.publishedAt,
            detectedAt: new Date().toISOString()
        });
    });

    // Keep only last 100 activities
    Storage.set('sa_competitor_activity', activity.slice(0, 100));
}

export function getRecentActivity(limit = 20) {
    const activity = Storage.get('sa_competitor_activity', []);
    return activity.slice(0, limit);
}

export function getActivityForCreator(creatorId, limit = 10) {
    const activity = Storage.get('sa_competitor_activity', []);
    return activity.filter(a => a.creatorId === creatorId).slice(0, limit);
}

export function clearActivity() {
    Storage.set('sa_competitor_activity', []);
}

export function getAlertConfig(creatorId) {
    const config = Storage.get('sa_alerts_config', {});
    return config[creatorId] || { enabled: false, frequency: 'hourly' };
}

export function setAlertConfig(creatorId, enabled, frequency = 'hourly') {
    const config = Storage.get('sa_alerts_config', {});
    config[creatorId] = { enabled, frequency };
    Storage.set('sa_alerts_config', config);
}

export function getLastCheckTime() {
    return Storage.get('sa_last_check_time', null);
}

export function setLastCheckTime() {
    Storage.set('sa_last_check_time', new Date().toISOString());
}
