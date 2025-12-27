import { Storage } from './storage';

export async function checkForNewVideos(channelId, platform = 'youtube') {
    if (platform !== 'youtube') {
        // Only YouTube is supported for now
        return { hasNew: false, newVideos: [] };
    }

    try {
        // Get last known video for this channel
        const lastKnown = Storage.get(`sa_last_video_${channelId}`, null);

        // Fetch latest videos from YouTube
        const response = await fetch(`/api/youtube/channel-videos?channelId=${channelId}&maxResults=5`);
        const data = await response.json();

        if (!data.success || !data.videos || data.videos.length === 0) {
            return { hasNew: false, newVideos: [] };
        }

        const latestVideo = data.videos[0];

        // Check if this is a new video
        if (!lastKnown || latestVideo.id !== lastKnown.id) {
            // Store the new latest video
            Storage.set(`sa_last_video_${channelId}`, latestVideo);

            // If we had a previous video, this is genuinely new
            if (lastKnown) {
                // Find all new videos since last check
                const newVideos = [];
                for (const video of data.videos) {
                    if (video.id === lastKnown.id) break;
                    newVideos.push(video);
                }

                return { hasNew: true, newVideos };
            }
        }

        return { hasNew: false, newVideos: [] };
    } catch (error) {
        console.error('Error checking for new videos:', error);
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

        const result = await checkForNewVideos(creator.channelId || creator.id, creator.platform);

        if (result.hasNew) {
            results.push({
                creator,
                newVideos: result.newVideos
            });

            // Store activity
            storeActivity(creator, result.newVideos);
        }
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
            platform: creator.platform,
            videoId: video.id,
            videoTitle: video.title,
            videoThumbnail: video.thumbnail,
            views: video.viewCount,
            likes: video.likeCount,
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
