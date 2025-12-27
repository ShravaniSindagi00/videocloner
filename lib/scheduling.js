'use client';

/**
 * Smart Scheduling Library
 * Provides best time to post analysis and scheduling recommendations
 */

import { Storage } from './storage';

const STORAGE_KEY = 'sa_engagement_times';
const SCHEDULE_KEY = 'sa_scheduled_posts';

/**
 * Get engagement time data from storage
 */
export function getEngagementData() {
    return Storage.get(STORAGE_KEY, {
        youtube: { byDay: {}, byHour: Array(24).fill(0), lastUpdated: null },
        instagram: { byDay: {}, byHour: Array(24).fill(0), lastUpdated: null },
        tiktok: { byDay: {}, byHour: Array(24).fill(0), lastUpdated: null }
    });
}

/**
 * Save engagement time data
 */
export function saveEngagementData(data) {
    Storage.set(STORAGE_KEY, data);
}

/**
 * Analyze videos to extract engagement time patterns
 */
export function analyzeEngagementTimes(videos, platform = 'youtube') {
    const data = getEngagementData();

    if (!videos || videos.length === 0) return data;

    const platformData = data[platform] || { byDay: {}, byHour: Array(24).fill(0) };
    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

    // Initialize days if not present
    dayNames.forEach(day => {
        if (!platformData.byDay[day]) {
            platformData.byDay[day] = Array(24).fill(0);
        }
    });

    // Analyze each video's performance by publish time
    videos.forEach(video => {
        if (!video.publishedAt) return;

        const pubDate = new Date(video.publishedAt);
        const day = pubDate.getDay();
        const hour = pubDate.getHours();
        const dayName = dayNames[day];

        // Weight by engagement (likes + comments) or views
        const weight = video.outlier === 'viral' ? 5 :
            (video.views > 100000 ? 3 :
                (video.views > 10000 ? 2 : 1));

        platformData.byDay[dayName][hour] += weight;
        platformData.byHour[hour] += weight;
    });

    platformData.lastUpdated = new Date().toISOString();
    data[platform] = platformData;

    saveEngagementData(data);
    return data;
}

/**
 * Get best times to post for a platform
 */
export function getBestTimes(platform = 'youtube', count = 5) {
    const data = getEngagementData();
    const platformData = data[platform];

    if (!platformData || !platformData.byDay) {
        return getDefaultBestTimes();
    }

    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const slots = [];

    // Collect all day/hour combinations with their scores
    dayNames.forEach((day, dayIndex) => {
        const dayData = platformData.byDay[day] || Array(24).fill(0);
        dayData.forEach((score, hour) => {
            if (score > 0) {
                slots.push({
                    day,
                    dayIndex,
                    hour,
                    score,
                    label: formatTimeSlot(day, hour)
                });
            }
        });
    });

    // Sort by score and return top slots
    const topSlots = slots
        .sort((a, b) => b.score - a.score)
        .slice(0, count);

    // If not enough data, return defaults
    if (topSlots.length < count) {
        return getDefaultBestTimes().slice(0, count);
    }

    return topSlots;
}

/**
 * Get default best times (general social media recommendations)
 */
function getDefaultBestTimes() {
    return [
        { day: 'Sat', dayIndex: 6, hour: 14, score: 100, label: 'Saturday 2 PM', isDefault: true },
        { day: 'Sun', dayIndex: 0, hour: 11, score: 95, label: 'Sunday 11 AM', isDefault: true },
        { day: 'Wed', dayIndex: 3, hour: 18, score: 90, label: 'Wednesday 6 PM', isDefault: true },
        { day: 'Fri', dayIndex: 5, hour: 17, score: 85, label: 'Friday 5 PM', isDefault: true },
        { day: 'Thu', dayIndex: 4, hour: 19, score: 80, label: 'Thursday 7 PM', isDefault: true },
    ];
}

/**
 * Format time slot for display
 */
function formatTimeSlot(day, hour) {
    const period = hour >= 12 ? 'PM' : 'AM';
    const displayHour = hour === 0 ? 12 : hour > 12 ? hour - 12 : hour;
    return `${day} ${displayHour} ${period}`;
}

/**
 * Generate heat map data for visualization
 */
export function getHeatMapData(platform = 'youtube') {
    const data = getEngagementData();
    const platformData = data[platform];
    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

    // Create 7x24 grid
    const grid = dayNames.map((day, dayIndex) => {
        const dayData = platformData?.byDay?.[day] || Array(24).fill(0);
        return {
            day,
            dayIndex,
            hours: dayData.map((value, hour) => ({
                hour,
                value,
                label: formatTimeSlot(day, hour)
            }))
        };
    });

    // Calculate max value for normalization
    const maxValue = Math.max(1, ...grid.flatMap(d => d.hours.map(h => h.value)));

    // Normalize values to 0-100
    grid.forEach(day => {
        day.hours = day.hours.map(h => ({
            ...h,
            normalized: Math.round((h.value / maxValue) * 100)
        }));
    });

    return { grid, maxValue };
}

/**
 * Get next best posting slot
 */
export function getNextBestSlot(platform = 'youtube') {
    const bestTimes = getBestTimes(platform, 10);
    const now = new Date();
    const currentDay = now.getDay();
    const currentHour = now.getHours();

    // Find the next available best time slot
    for (const slot of bestTimes) {
        if (slot.dayIndex > currentDay ||
            (slot.dayIndex === currentDay && slot.hour > currentHour)) {
            // Calculate the actual date
            const daysUntil = slot.dayIndex >= currentDay
                ? slot.dayIndex - currentDay
                : 7 - currentDay + slot.dayIndex;

            const targetDate = new Date(now);
            targetDate.setDate(targetDate.getDate() + daysUntil);
            targetDate.setHours(slot.hour, 0, 0, 0);

            return {
                ...slot,
                date: targetDate,
                displayDate: formatDisplayDate(targetDate)
            };
        }
    }

    // If no slot found this week, return first slot next week
    const firstSlot = bestTimes[0];
    if (firstSlot) {
        const daysUntil = 7 - currentDay + firstSlot.dayIndex;
        const targetDate = new Date(now);
        targetDate.setDate(targetDate.getDate() + daysUntil);
        targetDate.setHours(firstSlot.hour, 0, 0, 0);

        return {
            ...firstSlot,
            date: targetDate,
            displayDate: formatDisplayDate(targetDate)
        };
    }

    return null;
}

/**
 * Format date for display
 */
function formatDisplayDate(date) {
    const options = { weekday: 'short', month: 'short', day: 'numeric' };
    const dateStr = date.toLocaleDateString('en-US', options);
    const hour = date.getHours();
    const period = hour >= 12 ? 'PM' : 'AM';
    const displayHour = hour === 0 ? 12 : hour > 12 ? hour - 12 : hour;
    return `${dateStr} at ${displayHour} ${period}`;
}

/**
 * Schedule a post
 */
export function schedulePost(post) {
    const scheduled = Storage.get(SCHEDULE_KEY, []);
    const newPost = {
        ...post,
        id: post.id || `post-${Date.now()}`,
        scheduledAt: post.scheduledAt || new Date().toISOString(),
        status: 'scheduled'
    };
    scheduled.push(newPost);
    Storage.set(SCHEDULE_KEY, scheduled);
    return newPost;
}

/**
 * Get scheduled posts
 */
export function getScheduledPosts() {
    return Storage.get(SCHEDULE_KEY, []);
}

/**
 * Cancel a scheduled post
 */
export function cancelScheduledPost(postId) {
    const scheduled = Storage.get(SCHEDULE_KEY, []);
    const updated = scheduled.filter(p => p.id !== postId);
    Storage.set(SCHEDULE_KEY, updated);
    return updated;
}

/**
 * Get scheduling insights summary
 */
export function getSchedulingInsights(platform = 'youtube') {
    const bestTimes = getBestTimes(platform, 3);
    const nextSlot = getNextBestSlot(platform);
    const data = getEngagementData();
    const hasData = data[platform]?.lastUpdated;

    return {
        hasData: !!hasData,
        lastUpdated: hasData ? new Date(data[platform].lastUpdated) : null,
        topSlots: bestTimes,
        nextRecommended: nextSlot,
        platform
    };
}

export const Scheduling = {
    getEngagementData,
    saveEngagementData,
    analyzeEngagementTimes,
    getBestTimes,
    getHeatMapData,
    getNextBestSlot,
    schedulePost,
    getScheduledPosts,
    cancelScheduledPost,
    getSchedulingInsights
};
