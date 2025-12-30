/**
 * Serper Result Parser
 * Extracts profile information from Google Search results
 */

/**
 * Parse a single Serper result to extract profile info
 * @param {Object} result - Raw Serper organic result
 * @param {string} expectedPlatform - The platform we searched for
 * @returns {Object|null} Parsed profile or null if not a valid profile
 */
export function parseSerperResult(result, expectedPlatform) {
    const { title, link, snippet } = result;

    if (!link) return null;

    let platform = null;
    let handle = null;
    let name = null;

    // Detect platform and extract handle from URL
    if (link.includes('instagram.com')) {
        platform = 'instagram';
        // Match: instagram.com/username or instagram.com/username/
        const match = link.match(/instagram\.com\/([^\/\?]+)/);
        if (match && !['p', 'reel', 'explore', 'stories', 'accounts', 'directory'].includes(match[1])) {
            handle = match[1];
        }
    } else if (link.includes('tiktok.com')) {
        platform = 'tiktok';
        // Match: tiktok.com/@username
        const match = link.match(/tiktok\.com\/@([^\/\?]+)/);
        if (match) {
            handle = match[1];
        }
    } else if (link.includes('youtube.com')) {
        platform = 'youtube';
        // Match: youtube.com/@handle or youtube.com/c/name or youtube.com/channel/id
        const handleMatch = link.match(/youtube\.com\/@([^\/\?]+)/);
        const channelMatch = link.match(/youtube\.com\/(?:c|channel)\/([^\/\?]+)/);
        handle = handleMatch ? handleMatch[1] : (channelMatch ? channelMatch[1] : null);
    }

    // Skip if we couldn't extract a handle or platform doesn't match expected
    if (!handle || !platform) return null;
    if (expectedPlatform && platform !== expectedPlatform) return null;

    // Skip common non-profile pages
    const skipHandles = [
        'explore', 'search', 'trending', 'about', 'help', 'terms', 'privacy',
        'feed', 'discover', 'live', 'hashtag', 'tag', 'location', 'music'
    ];
    if (skipHandles.includes(handle.toLowerCase())) return null;

    // Extract name from title
    // Patterns: "Name (@handle)" or "Name | Platform" or just "Name"
    if (title) {
        const nameMatch = title.match(/^([^(@|•]+)/);
        if (nameMatch) {
            name = nameMatch[1].trim();
            // Remove platform suffixes
            name = name.replace(/\s*[-–]\s*(Instagram|TikTok|YouTube).*$/i, '').trim();
            name = name.replace(/\s*\|\s*(Instagram|TikTok|YouTube).*$/i, '').trim();
        }
    }

    // Extract follower/subscriber count from snippet
    let followers = null;
    let subscribers = null;
    let views = null;

    if (snippet) {
        // Followers for Instagram/TikTok
        const followerMatch = snippet.match(/(\d+(?:\.\d+)?)\s*([KMB]?)\s*(?:followers|Followers)/i);
        if (followerMatch) {
            let count = parseFloat(followerMatch[1]);
            const multiplier = followerMatch[2].toUpperCase();
            if (multiplier === 'K') count *= 1000;
            else if (multiplier === 'M') count *= 1000000;
            else if (multiplier === 'B') count *= 1000000000;
            followers = Math.round(count);
        }

        // Subscribers for YouTube
        const subscriberMatch = snippet.match(/(\d+(?:\.\d+)?)\s*([KMB]?)\s*(?:subscribers?)/i);
        if (subscriberMatch) {
            let count = parseFloat(subscriberMatch[1]);
            const multiplier = subscriberMatch[2].toUpperCase();
            if (multiplier === 'K') count *= 1000;
            else if (multiplier === 'M') count *= 1000000;
            else if (multiplier === 'B') count *= 1000000000;
            subscribers = Math.round(count);
        }

        // Views for YouTube
        const viewMatch = snippet.match(/(\d+(?:\.\d+)?)\s*([KMB]?)\s*(?:views)/i);
        if (viewMatch) {
            let count = parseFloat(viewMatch[1]);
            const multiplier = viewMatch[2].toUpperCase();
            if (multiplier === 'K') count *= 1000;
            else if (multiplier === 'M') count *= 1000000;
            else if (multiplier === 'B') count *= 1000000000;
            views = Math.round(count);
        }
    }

    // Also try to extract @ handle from snippet for better accuracy
    let actualHandle = handle;
    if (snippet) {
        const handleMatch = snippet.match(/@([a-zA-Z0-9_.]+)/);
        if (handleMatch && handleMatch[1].length > 2) {
            actualHandle = handleMatch[1];
        }
    }

    // Build stats based on platform
    const stats = {};
    if (platform === 'youtube') {
        stats.subscribers = subscribers;
        stats.views = views;
    } else {
        stats.followers = followers;
    }

    return {
        handle: actualHandle,
        name: name || handle,
        platform,
        description: snippet || '',
        url: link,
        provenance: 'serper',
        // Platform-specific stats
        followers: platform === 'youtube' ? subscribers : followers,
        views: platform === 'youtube' ? views : null,
        avatar: null
    };
}


/**
 * Parse all Serper results for a platform
 * @param {Array} organicResults - Array of Serper organic results
 * @param {string} platform - Target platform
 * @returns {Array} Array of parsed profiles
 */
export function parseSerperResults(organicResults, platform) {
    if (!organicResults || !Array.isArray(organicResults)) return [];

    const profiles = [];
    const seenHandles = new Set();

    for (const result of organicResults) {
        const profile = parseSerperResult(result, platform);

        if (profile && !seenHandles.has(profile.handle.toLowerCase())) {
            seenHandles.add(profile.handle.toLowerCase());
            profiles.push(profile);
        }
    }

    return profiles;
}

/**
 * Generate avatar URL placeholder based on handle
 * @param {string} handle - Profile handle
 * @param {string} platform - Platform name
 * @returns {string} Avatar URL
 */
export function generateAvatarPlaceholder(handle, platform) {
    const colors = {
        instagram: 'E1306C',
        tiktok: '000000',
        youtube: 'FF0000'
    };
    const color = colors[platform] || '6366f1';
    const initials = handle.substring(0, 2).toUpperCase();
    return `https://ui-avatars.com/api/?name=${encodeURIComponent(initials)}&background=${color}&color=fff&size=200`;
}

/**
 * Parse Modash search results to extract influencer profile URLs
 * Modash has curated influencer listings with thumbnails and stats
 * @param {Array} organicResults - Serper results from site:modash.io search
 * @returns {Array} Array of Modash listing URLs for further parsing
 */
export function parseModashResults(organicResults) {
    if (!organicResults || !Array.isArray(organicResults)) return [];

    const listings = [];

    for (const result of organicResults) {
        const { title, link, snippet } = result;

        // Only process Modash influencer listing pages
        if (!link || !link.includes('modash.io/find-influencers')) continue;

        // Extract location/niche from URL
        // e.g., modash.io/find-influencers/united-arab-emirates/dubai/food
        const pathMatch = link.match(/find-influencers\/([^\/]+)\/([^\/]+)\/([^\/\?]+)/);

        let country = null;
        let city = null;
        let niche = null;

        if (pathMatch) {
            country = pathMatch[1].replace(/-/g, ' ');
            city = pathMatch[2].replace(/-/g, ' ');
            niche = pathMatch[3].replace(/-/g, ' ');
        }

        listings.push({
            url: link,
            title: title || '',
            snippet: snippet || '',
            country,
            city,
            niche,
            platform: 'instagram', // Modash primarily lists Instagram influencers
            provenance: 'modash'
        });
    }

    return listings;
}

export default {
    parseSerperResult,
    parseSerperResults,
    generateAvatarPlaceholder,
    parseModashResults
};

