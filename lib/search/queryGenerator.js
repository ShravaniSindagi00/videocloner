/**
 * Query Generator for Serper-based Channel Discovery
 * Generates platform-specific Google search queries
 */

// Creator type terms to use in queries
const CREATOR_TERMS = {
    instagram: ['blogger', 'influencer', 'creator'],
    tiktok: ['creator', 'tiktoker', 'influencer'],
    youtube: ['youtuber', 'channel', 'creator']
};

/**
 * Generate Serper-friendly search queries for each platform
 * @param {Object} parsedQuery - Output from queryParser.parseQuery()
 * @returns {Array} Array of query objects with query string and platform
 */
export function generateSerperQueries(parsedQuery) {
    const { topic, location } = parsedQuery;
    const queries = [];

    const topicStr = topic.join(' ');
    const locationStr = location.length > 0 ? location.join(' ') : '';

    // Generate queries for each platform
    const platforms = ['instagram', 'tiktok', 'youtube'];

    for (const platform of platforms) {
        const creatorTerms = CREATOR_TERMS[platform];

        // Primary query: topic + top creator term + location + platform
        // Ensure platform name is included at the end even with location
        const primaryQuery = locationStr
            ? `${topicStr} ${creatorTerms[0]} ${locationStr} ${platform}`
            : `${topicStr} ${creatorTerms[0]} ${platform}`;

        queries.push({
            query: primaryQuery,
            platform,
            type: 'primary'
        });

        // Secondary query: slightly different term for variety
        if (creatorTerms.length > 1) {
            const secondaryQuery = locationStr
                ? `${topicStr} ${creatorTerms[1]} ${locationStr} ${platform}`
                : `${topicStr} ${creatorTerms[1]} ${platform}`;

            queries.push({
                query: secondaryQuery,
                platform,
                type: 'secondary'
            });
        }
    }

    return queries;
}


/**
 * Generate a simpler set of queries (one per platform)
 * @param {Object} parsedQuery - Output from queryParser.parseQuery()
 * @returns {Array} Array of query objects
 */
export function generateSimpleQueries(parsedQuery) {
    const { topic, location } = parsedQuery;

    const topicStr = topic.join(' ');
    const locationStr = location.length > 0 ? location.join(' ') : '';

    return [
        {
            query: locationStr
                ? `${topicStr} blogger ${locationStr} instagram`
                : `${topicStr} blogger instagram`,
            platform: 'instagram'
        },
        {
            query: locationStr
                ? `${topicStr} creator ${locationStr} tiktok`
                : `${topicStr} creator tiktok`,
            platform: 'tiktok'
        },
        {
            query: locationStr
                ? `${topicStr} youtuber ${locationStr} youtube`
                : `${topicStr} youtuber youtube`,
            platform: 'youtube'
        }
    ];
}

/**
 * Generate Modash-enhanced query for Instagram influencer discovery
 * This searches for influencer listings on Modash which have curated data
 * @param {Object} parsedQuery - Output from queryParser.parseQuery()
 * @returns {Object} Query object for Modash search
 */
export function generateModashQuery(parsedQuery) {
    const { topic, location } = parsedQuery;

    const topicStr = topic.join(' ');
    const locationStr = location.length > 0 ? location.join(' ') : '';

    // Search Modash for curated influencer listings
    const query = locationStr
        ? `site:modash.io ${topicStr} ${locationStr} influencer`
        : `site:modash.io ${topicStr} influencer`;

    return {
        query,
        platform: 'modash',
        type: 'enhanced'
    };
}

export default { generateSerperQueries, generateSimpleQueries, generateModashQuery };

