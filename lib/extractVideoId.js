/**
 * Extracts a clean, stable video ID from any URL or raw identifier.
 *
 * Used by analyze routes to ensure a consistent `video_id` is saved
 * to `video_analysis` and `user_video_analysis` regardless of how the
 * URL was formed (short link, full URL, numeric ID, etc).
 *
 * @param {string} raw  - Raw URL or ID string (decoded, not encoded)
 * @param {string} platform - 'youtube' | 'tiktok' | 'instagram'
 * @returns {string} - Cleaned video ID
 */
export function extractVideoId(raw, platform) {
    if (!raw) return raw;

    const s = raw.trim();

    switch (platform) {
        case 'youtube': {
            // Already a plain ID (e.g. "dQw4w9WgXcQ") — no slashes
            if (!s.includes('/') && !s.includes('?')) return s;

            // youtu.be/ID
            const shortMatch = s.match(/youtu\.be\/([A-Za-z0-9_-]{11})/);
            if (shortMatch) return shortMatch[1];

            // youtube.com/watch?v=ID  or  /shorts/ID  or  /embed/ID
            const longMatch = s.match(
                /(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/
            );
            if (longMatch) return longMatch[1];

            return s; // fallback — return as-is
        }

        case 'tiktok': {
            // Already a plain numeric ID
            if (/^\d+$/.test(s)) return s;

            // https://www.tiktok.com/@handle/video/1234567890
            // https://vm.tiktok.com/XXXXX/
            const videoMatch = s.match(/\/video\/(\d+)/);
            if (videoMatch) return videoMatch[1];

            const vMatch = s.match(/\/v\/(\d+)/);
            if (vMatch) return vMatch[1];

            return s; // fallback
        }

        case 'instagram': {
            // Already a plain shortcode (no slashes)
            if (!s.includes('/')) return s;

            // https://www.instagram.com/reel/ABC123/
            // https://www.instagram.com/p/ABC123/
            const reelMatch = s.match(/\/(?:reel|reels|p)\/([A-Za-z0-9_-]+)/);
            if (reelMatch) return reelMatch[1];

            return s; // fallback
        }

        default:
            return s;
    }
}
