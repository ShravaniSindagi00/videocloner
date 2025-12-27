
export const MOCK_DATA = {
    instagram: {
        profile: {
            username: 'mock_user',
            full_name: 'Mock User',
            biography: 'This is a mock profile for testing when the API key is missing.',
            profile_pic_url: 'https://ui-avatars.com/api/?name=Mock+User&background=random',
            edge_followed_by: { count: 12345 },
            provenance: 'mock'
        },
        videos: [
            {
                id: 'mock_ig_1',
                title: 'Mock Reel 1',
                thumbnail: 'https://picsum.photos/300/533', // Vertical aspect
                publishedAt: new Date().toISOString(),
                views: 5000,
                likes: 120,
                comments: 45,
                duration: 'PT15S',
                platform: 'instagram',
                videoUrl: 'https://www.instagram.com',
                metrics: { engagement: 0.05, multiplier: 1.2 },
                provenance: 'mock',
                attributes: {
                    hasFace: true,
                    hasText: false,
                    dominantColor: '#FF5733',
                    aspectRatio: '9:16'
                }
            },
            {
                id: 'mock_ig_2',
                title: 'Mock Reel 2',
                thumbnail: 'https://picsum.photos/301/533',
                publishedAt: new Date(Date.now() - 86400000).toISOString(),
                views: 8500,
                likes: 300,
                comments: 60,
                duration: 'PT30S',
                platform: 'instagram',
                videoUrl: 'https://www.instagram.com',
                metrics: { engagement: 0.08, multiplier: 1.5 },
                provenance: 'mock',
                attributes: {
                    hasFace: false,
                    hasText: true,
                    dominantColor: '#33FF57',
                    aspectRatio: '9:16'
                }
            }
        ]
    },
    youtube: {
        channel: {
            id: 'mock_yt_channel',
            snippet: {
                title: 'Mock Channel',
                thumbnails: { high: { url: 'https://ui-avatars.com/api/?name=Mock+Channel&background=ff0000&color=fff' } }
            },
            statistics: { subscriberCount: 100000 },
            provenance: 'mock'
        },
        videos: [
            {
                id: 'mock_yt_1',
                snippet: {
                    title: 'Mock YouTube Video 1',
                    thumbnails: { high: { url: 'https://picsum.photos/640/360' } }, // Landscape
                    publishedAt: new Date().toISOString(),
                    channelTitle: 'Mock Channel',
                    channelId: 'mock_yt_channel'
                },
                statistics: { viewCount: 25000, likeCount: 1500, commentCount: 300, risk: 'low' },
                contentDetails: { duration: 'PT10M5S' },
                provenance: 'mock',
                attributes: {
                    hasFace: true,
                    hasText: true,
                    dominantColor: '#3357FF',
                    aspectRatio: '16:9'
                }
            }
        ]
    },
    tiktok: {
        videos: [
            {
                aweme_id: 'mock_tt_1',
                desc: 'Mock TikTok Video 1',
                video: { cover: { url_list: ['https://picsum.photos/300/533'] }, play_addr: { url_list: ['#'] } },
                statistics: { play_count: 50000, digg_count: 5000, comment_count: 200 },
                create_time: Math.floor(Date.now() / 1000),
                author: { nickname: 'Mock TikToker', unique_id: 'mock_tiktok', follower_count: 50000, avatar_thumb: { url_list: ['https://ui-avatars.com/api/?name=MT'] } },
                provenance: 'mock',
                attributes: {
                    hasFace: true,
                    hasText: false,
                    dominantColor: '#000000',
                    aspectRatio: '9:16'
                }
            }
        ]
    }
};
