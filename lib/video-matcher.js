import { Storage } from './storage';

// Key for storing manual links: { [youtubeId]: [ { platform, url, id } ] }
const MANUAL_LINKS_KEY = 'sa_manual_links';

export const VideoMatcher = {
    getManualLinks(videoId) {
        const links = Storage.get(MANUAL_LINKS_KEY, {});
        return links[videoId] || [];
    },

    addManualLink(videoId, linkData) {
        const links = Storage.get(MANUAL_LINKS_KEY, {});
        if (!links[videoId]) links[videoId] = [];

        // Avoid duplicates
        const exists = links[videoId].find(l => l.platform === linkData.platform && l.id === linkData.id);
        if (exists) return links[videoId];

        links[videoId].push(linkData);
        Storage.set(MANUAL_LINKS_KEY, links);
        return links[videoId];
    },

    removeManualLink(videoId, linkId) {
        const links = Storage.get(MANUAL_LINKS_KEY, {});
        if (!links[videoId]) return [];

        links[videoId] = links[videoId].filter(l => l.id !== linkId);
        Storage.set(MANUAL_LINKS_KEY, links);
        return links[videoId];
    },

    // Fuzzy match logic
    findMatches(sourceVideo, candidateVideos) {
        if (!candidateVideos || candidateVideos.length === 0) return [];

        const matches = [];
        const sourceTitle = sourceVideo.title.toLowerCase().replace(/[^\w\s]/g, '');

        candidateVideos.forEach(candidate => {
            // 1. Strict ID check (if we had it)
            // 2. Title similarity
            const candidateTitle = candidate.title.toLowerCase().replace(/[^\w\s]/g, '');

            // Simple containment check for now, can be improved with Levenshtein
            if (sourceTitle.includes(candidateTitle) || candidateTitle.includes(sourceTitle)) {
                matches.push({
                    ...candidate,
                    matchType: 'fuzzy',
                    confidence: 0.8
                });
            }
        });

        return matches;
    }
};
