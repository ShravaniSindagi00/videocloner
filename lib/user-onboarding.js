'use strict';

import { Storage } from '@/lib/storage';

const ONBOARDING_KEYS = {
    PROFILES: 'sa_real_stats',
    CONNECTIONS: 'sa_connections'
};

export function extractHandle(url, platform) {
    if (!url || typeof url !== 'string') return null;

    const cleanUrl = url.trim().toLowerCase();

    if (!cleanUrl.includes('/') && !cleanUrl.includes('.')) {
        return cleanUrl.replace('@', '');
    }

    try {
        let handle = cleanUrl.replace(/^https?:\/\//, '').replace(/^www\./, '');

        if (platform === 'tiktok') {
            const match = handle.match(/tiktok\.com\/@?([^\/\?]+)/);
            return match ? match[1] : null;
        }

        if (platform === 'instagram') {
            const match = handle.match(/instagram\.com\/([^\/\?]+)/);
            return match ? match[1] : null;
        }

        if (platform === 'twitter') {
            const match = handle.match(/(x\.com|twitter\.com)\/([^\/\?]+)/);
            return match ? match[2] : null;
        }

        return null;
    } catch {
        return null;
    }
}

export async function saveOnboardingData(data) {
    const { firstName, lastName, creatorType, socialProfiles, niche } = data;

    const response = await fetch('/api/onboarding', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            firstName,
            lastName,
            creatorType,
            niche
        })
    });

    if (!response.ok) {
        const err = await response.json();
        throw new Error(err.error || 'Onboarding failed');
    }

    const connections = { youtube: false, instagram: false, tiktok: false, twitter: false };
    const profiles = {};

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
                    .catch(() => {})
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
                    .catch(() => {})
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
                    .catch(() => {})
            );
        }
    }

    await Promise.all(scrapeTasks);

    Storage.set(ONBOARDING_KEYS.PROFILES, profiles);
    Storage.set(ONBOARDING_KEYS.CONNECTIONS, connections);

    return { success: true, profiles, connections };
}

async function fetchProfileStats(handle, platform) {
    try {
        const response = await fetch(
            `/api/social-stats?handle=${encodeURIComponent(handle)}&platform=${platform}`
        );
        const data = await response.json();

        if (data.success && data.stats) {
            return data.stats;
        }

        return null;
    } catch {
        return null;
    }
}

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
