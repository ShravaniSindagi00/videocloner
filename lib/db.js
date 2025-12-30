import Dexie from 'dexie';

export const db = new Dexie('KeywordResearchDB');

// Schema definition
db.version(1).stores({
    keywords: 'key, cachedAt, expiresAt',
    videos: 'videoId, storedAt'
});

/**
 * Advanced Console Logging Helper
 */
const log = (msg, data) => {
    console.log(`%c[DB] ${msg}`, 'color: #8b5cf6; font-weight: bold;', data);
};

export const cache = {
    async get(key) {
        const result = await db.keywords.get(key);
        if (!result) return null;

        const now = Date.now();
        if (now > result.expiresAt) {
            log(`Cache expired for: ${key}`, { expiredAt: new Date(result.expiresAt) });
            await db.keywords.delete(key);
            return null;
        }

        log(`Cache hit for: ${key}`, {
            cachedAt: new Date(result.cachedAt),
            expiresInMins: Math.round((result.expiresAt - now) / 60000)
        });
        return result.payload;
    },

    async set(key, payload, ttlHours = 24) {
        const now = Date.now();
        const expiresAt = now + (ttlHours * 60 * 60 * 1000);

        log(`Caching results for: ${key}`, {
            ttlHours,
            expiresAt: new Date(expiresAt)
        });

        await db.keywords.put({
            key,
            payload,
            cachedAt: now,
            expiresAt
        });
    }
};
