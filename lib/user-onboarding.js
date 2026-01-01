'use strict';

import { Storage } from '@/lib/storage';

/**
 * User Onboarding Data Manager
 * Handles storage and retrieval of onboarding profile data
 */

const ONBOARDING_KEYS = {
    DATA: 'onboarding_user_data',
    COMPLETE: 'onboarding_complete',
    PROFILES: 'sa_real_stats',
    CONNECTIONS: 'sa_connections'
};

/**
 * Extract username from social URL
 */
export function extractHandle(url, platform) {
    if (!url || typeof url !== 'string') return null;

    const cleanUrl = url.trim().toLowerCase();

    // Already just a handle
    if (!cleanUrl.includes('/') && !cleanUrl.includes('.')) {
        return cleanUrl.replace('@', '');
    }

    try {
        let handle = cleanUrl;

        // Remove protocol and www
        handle = handle.replace(/^https?:\/\//, '').replace(/^www\./, '');

        // Platform-specific extraction
        if (platform === 'tiktok') {
            // tiktok.com/@username or tiktok.com/username
            const match = handle.match(/tiktok\.com\/@?([^\/\?]+)/);
            return match ? match[1] : null;
        } else if (platform === 'instagram') {
            // instagram.com/username
            const match = handle.match(/instagram\.com\/([^\/\?]+)/);
            return match ? match[1] : null;
        } else if (platform === 'twitter') {
            // x.com/username or twitter.com/username
            const match = handle.match(/(x\.com|twitter\.com)\/([^\/\?]+)/);
            return match ? match[2] : null;
        }

        return null;
    } catch {
        return null;
    }
}

/**
 * Save onboarding data and trigger profile scraping
 */
export async function saveOnboardingData(data) {
    const { firstName, lastName, creatorType, socialProfiles, niche, interests } = data;

    // Save basic user data
    const userData = {
        firstName,
        lastName,
        creatorType,
        niche,
        interests,
        createdAt: new Date().toISOString()
    };

    Storage.set(ONBOARDING_KEYS.DATA, userData);

    // Process social profiles and fetch stats
    const connections = { youtube: false, instagram: false, tiktok: false, twitter: false };
    const profiles = Storage.get(ONBOARDING_KEYS.PROFILES, {});

    const scrapeTasks = [];

    if (socialProfiles?.tiktok) {
        const handle = extractHandle(socialProfiles.tiktok, 'tiktok');
        if (handle) {
            scrapeTasks.push(
                fetchProfileStats(handle, 'tiktok')
                    .then(stats => {
                        if (stats) {
                            profiles.tiktok = stats;
                            connections.tiktok = true;
                        }
                    })
                    .catch(() => { })
            );
        }
    }

    if (socialProfiles?.instagram) {
        const handle = extractHandle(socialProfiles.instagram, 'instagram');
        if (handle) {
            scrapeTasks.push(
                fetchProfileStats(handle, 'instagram')
                    .then(stats => {
                        if (stats) {
                            profiles.instagram = stats;
                            connections.instagram = true;
                        }
                    })
                    .catch(() => { })
            );
        }
    }

    if (socialProfiles?.twitter) {
        const handle = extractHandle(socialProfiles.twitter, 'twitter');
        if (handle) {
            scrapeTasks.push(
                fetchProfileStats(handle, 'twitter')
                    .then(stats => {
                        if (stats) {
                            profiles.twitter = stats;
                            connections.twitter = true;
                        }
                    })
                    .catch(() => { })
            );
        }
    }

    // Wait for all scraping to complete
    await Promise.all(scrapeTasks);

    // Save results
    Storage.set(ONBOARDING_KEYS.PROFILES, profiles);
    Storage.set(ONBOARDING_KEYS.CONNECTIONS, connections);
    Storage.set(ONBOARDING_KEYS.COMPLETE, true);

    return { userData, profiles, connections };
}

/**
 * Fetch profile stats from API
 */
async function fetchProfileStats(handle, platform) {
    try {
        const response = await fetch(`/api/social-stats?handle=${encodeURIComponent(handle)}&platform=${platform}`);
        const data = await response.json();

        if (data.success && data.stats) {
            return data.stats;
        }
        return null;
    } catch (error) {
        console.error(`Error fetching ${platform} stats:`, error);
        return null;
    }
}

/**
 * Get stored onboarding data
 */
export function getOnboardingData() {
    return {
        userData: Storage.get(ONBOARDING_KEYS.DATA, null),
        profiles: Storage.get(ONBOARDING_KEYS.PROFILES, {}),
        connections: Storage.get(ONBOARDING_KEYS.CONNECTIONS, {}),
        isComplete: Storage.get(ONBOARDING_KEYS.COMPLETE, false)
    };
}

/**
 * Check if onboarding is complete
 */
export function isOnboardingComplete() {
    return Storage.get(ONBOARDING_KEYS.COMPLETE, false);
}

/**
 * Reset onboarding state (for testing)
 */
export function resetOnboarding() {
    Storage.remove(ONBOARDING_KEYS.DATA);
    Storage.remove(ONBOARDING_KEYS.COMPLETE);
    // Note: Don't remove profiles/connections as user may want to keep those
}

/**
 * Add a new social profile after onboarding
 */
export async function addSocialProfile(url, platform) {
    const handle = extractHandle(url, platform);
    if (!handle) {
        throw new Error('Invalid URL or handle');
    }

    const stats = await fetchProfileStats(handle, platform);
    if (!stats) {
        throw new Error('Could not fetch profile data');
    }

    const profiles = Storage.get(ONBOARDING_KEYS.PROFILES, {});
    const connections = Storage.get(ONBOARDING_KEYS.CONNECTIONS, {});

    profiles[platform] = stats;
    connections[platform] = true;

    Storage.set(ONBOARDING_KEYS.PROFILES, profiles);
    Storage.set(ONBOARDING_KEYS.CONNECTIONS, connections);

    return stats;
}
