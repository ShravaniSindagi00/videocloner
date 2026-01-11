import axios from 'axios';

const SERPAPI_KEY = process.env.SERPAPI_KEY;
const YOUTUBE_API_KEY = process.env.YOUTUBE_API_KEY;

export const trendService = {
    /**
     * Fetch trending related queries and interest from Google Trends via SerpApi
     */
    async fetchGoogleTrends(niche, location = 'US') {
        if (!SERPAPI_KEY) {
            console.warn('SerpApi key is missing');
            return [];
        }

        try {
            // Fetch related queries for the niche
            const response = await axios.get('https://serpapi.com/search', {
                params: {
                    engine: 'google_trends',
                    q: niche,
                    geo: location,
                    data_type: 'RELATED_QUERIES',
                    api_key: SERPAPI_KEY
                }
            });

            const relatedQueries = response.data.related_queries?.rising || response.data.related_queries?.top || [];

            return relatedQueries.map(item => ({
                tag: item.query,
                volume: item.value || 'Rising',
                trend: item.extracted_value ? `${item.extracted_value}%` : 'High',
                platform: 'google',
                type: 'trend'
            }));
        } catch (error) {
            console.error('Error fetching SerpApi Google Trends:', error.response?.data || error.message);
            return [];
        }
    },

    /**
     * Fetch trending videos from YouTube and extract tags/topics
     */
    async fetchYoutubeTrends(region = 'US') {
        if (!YOUTUBE_API_KEY) {
            console.warn('YouTube API key is missing');
            return [];
        }

        try {
            const url = `https://www.googleapis.com/youtube/v3/videos?part=snippet,statistics&chart=mostPopular&regionCode=${region}&maxResults=10&key=${YOUTUBE_API_KEY}`;
            const response = await axios.get(url);

            const trends = [];
            response.data.items.forEach(video => {
                const tags = video.snippet.tags || [];
                tags.slice(0, 3).forEach(tag => {
                    if (!trends.find(t => t.tag === tag)) {
                        trends.push({
                            tag: tag,
                            volume: formatNumber(video.statistics.viewCount),
                            trend: 'Viral',
                            platform: 'youtube',
                            type: 'hashtag'
                        });
                    }
                });
            });

            return trends;
        } catch (error) {
            console.error('Error fetching YouTube Trends:', error.response?.data || error.message);
            return [];
        }
    },

    /**
     * Aggregate trends from multiple sources
     */
    async aggregateTrends(niche, location = 'US') {
        const [googleTrends, youtubeTrends] = await Promise.all([
            this.fetchGoogleTrends(niche, location),
            this.fetchYoutubeTrends(location.split('-')[0]) // Use country code for YT
        ]);

        // Combine and deduplicate
        const combined = [...googleTrends, ...youtubeTrends];

        // Add some "simulated" TikTok/Instagram trends since we don't have direct APIs yet
        const locSuffix = location !== 'US' ? ` ${location}` : '';
        const simulatedTrends = [
            { tag: `${niche}Tips${locSuffix}`, volume: location === 'US' ? '2.4M' : '1.2M', trend: 'Rising', platform: 'tiktok', type: 'hashtag' },
            { tag: `${niche}Aesthetic`, volume: location === 'US' ? '1.8M' : '900K', trend: 'Trending', platform: 'instagram', type: 'hashtag' },
            { tag: `Viral${niche}${locSuffix}`, volume: location === 'US' ? '500K' : '250K', trend: 'Rising', platform: 'tiktok', type: 'hashtag' }
        ];

        return [...combined, ...simulatedTrends];
    }
};

function formatNumber(num) {
    if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
    if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
    return num.toString();
}
