import { NextResponse } from 'next/server';

const API_KEY = process.env.YOUTUBE_API_KEY;

export async function GET(request) {
    const { searchParams } = new URL(request.url);
    const query = searchParams.get('q');

    if (!query) {
        return NextResponse.json({ error: 'Query required' }, { status: 400 });
    }

    try {
        // 1. Search for videos with this keyword
        // limiting to 20 to save quota but get enough data
        const searchRes = await fetch(
            `https://www.googleapis.com/youtube/v3/search?part=snippet,id&maxResults=20&q=${encodeURIComponent(query)}&type=video&key=${API_KEY}`
        );
        const searchData = await searchRes.json();

        if (!searchData.items || searchData.items.length === 0) {
            return NextResponse.json({
                metrics: { volume: 'Low', competition: 'Low', score: 0 },
                videos: [],
                related: []
            });
        }

        const videoIds = searchData.items.map(item => item.id.videoId).join(',');

        // 2. Get Video Statistics (Views)
        const statsRes = await fetch(
            `https://www.googleapis.com/youtube/v3/videos?part=statistics&id=${videoIds}&key=${API_KEY}`
        );
        const statsData = await statsRes.json();
        const videos = statsData.items || [];

        // 3. Get Channel Statistics (Subscribers) for Competition
        // We need to fetch channel details for the top videos to see if small channels are ranking (low competition)
        // To save quota, we will just use a proxy based on view counts vs age for now, 
        // or assume competition is high if view counts are massive. 

        // Let's rely on View Counts for Volume and approximate Competition for now.

        // Logic:
        // Volume Proxy: Avg views of top 20 videos
        const totalViews = videos.reduce((acc, v) => acc + parseInt(v.statistics.viewCount || 0), 0);
        const avgViews = totalViews / videos.length;

        let volumeScore = 0;
        let volumeLabel = 'Low';
        if (avgViews > 10000) { volumeScore = 30; volumeLabel = 'Medium'; }
        if (avgViews > 100000) { volumeScore = 70; volumeLabel = 'High'; }
        if (avgViews > 1000000) { volumeScore = 100; volumeLabel = 'Very High'; }

        // Competition Proxy:
        // If videos have huge views but are recent, it's a hot topic.
        // If videos have low views, it's low demand.
        // A simple proxy: Keyword Length (Long tail = lower competition)
        const isLongTail = query.split(' ').length > 3;
        let competitionScore = isLongTail ? 30 : 80; // High score = High competition
        let competitionLabel = isLongTail ? 'Low' : 'High';

        // Overall Score (Higher is better)
        // Ideal: High Volume (high score), Low Competition (low score)
        // Formula: Volume (0-100) - (Competition (0-100) * 0.5)
        // Normalized to 0-100
        let overallScore = Math.max(0, Math.min(100, volumeScore - (competitionScore * 0.4)));
        if (isLongTail && volumeScore > 50) overallScore += 20; // Bonus for good long tail

        // 4. Extract "Related" keywords from titles of top videos
        const related = [];
        videos.slice(0, 5).forEach(v => {
            // Simple extraction: remove common words, take first 3 words
            // Real logic would be more complex NLP
            related.push(v.snippet.title);
        });

        return NextResponse.json({
            metrics: {
                volume: volumeLabel,
                volumeScore,
                competition: competitionLabel,
                competitionScore,
                overallScore: Math.round(overallScore)
            },
            videos: videos.map(v => ({
                id: v.id,
                title: v.snippet.title,
                channel: v.snippet.channelTitle,
                views: v.statistics.viewCount,
                thumbnail: v.snippet.thumbnails.medium.url,
                publishedAt: v.snippet.publishedAt // We can use this for "recency" later
            })),
            related: related.slice(0, 5) // Return top 5 titles as "related" ideas
        });

    } catch (error) {
        console.error('Keyword API Error:', error);
        return NextResponse.json({ error: 'Failed to fetch keyword data' }, { status: 500 });
    }
}
