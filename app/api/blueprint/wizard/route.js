import { NextResponse } from 'next/server';

const YOUTUBE_API_KEY = process.env.YOUTUBE_API_KEY;
const OPENAI_API_KEY = process.env.OPENAI_API_KEY;
const GEMINI_API_KEY = process.env.GEMINI_API_KEY;

export async function POST(req) {
    try {
        const { query } = await req.json();

        if (!query || query.trim().length < 3) {
            return NextResponse.json({ error: 'Query too short' }, { status: 400 });
        }

        console.log('[Wizard] Processing query:', query);

        // Run research tasks in parallel
        const [keywords, outliers, advice] = await Promise.all([
            fetchTrendingKeywords(query),
            fetchOutlierVideos(query),
            generateAdvice(query)
        ]);

        return NextResponse.json({
            success: true,
            query,
            keywords,
            outliers,
            advice: advice.tips,
            suggestedTitle: advice.title,
            suggestedHook: advice.hook
        });

    } catch (error) {
        console.error('[Wizard] Error:', error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}

// Fetch trending keywords related to query
async function fetchTrendingKeywords(query) {
    if (!YOUTUBE_API_KEY) {
        console.warn('[Wizard] No YouTube API key, using mock keywords');
        return getMockKeywords(query);
    }

    try {
        // Use YouTube search suggestions
        const searchUrl = `https://www.googleapis.com/youtube/v3/search?part=snippet&q=${encodeURIComponent(query)}&type=video&maxResults=25&order=viewCount&key=${YOUTUBE_API_KEY}`;
        const res = await fetch(searchUrl);
        const data = await res.json();

        if (!data.items) return getMockKeywords(query);

        // Extract common keywords from titles
        const allWords = data.items
            .map(item => item.snippet.title.toLowerCase())
            .join(' ')
            .split(/\s+/)
            .filter(word => word.length > 3 && !['this', 'that', 'with', 'from', 'your', 'have', 'what', 'when', 'will', 'just'].includes(word));

        // Count frequency
        const wordCount = {};
        allWords.forEach(word => {
            wordCount[word] = (wordCount[word] || 0) + 1;
        });

        // Get top keywords
        const topKeywords = Object.entries(wordCount)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 8)
            .map(([keyword, count]) => ({
                keyword,
                volume: count > 5 ? 'Very High' : count > 3 ? 'High' : 'Medium',
                trend: Math.random() > 0.5 ? '↑' : '→'
            }));

        // Add the original query as first keyword
        return [
            { keyword: query.toLowerCase(), volume: 'High', trend: '↑' },
            ...topKeywords.filter(k => k.keyword !== query.toLowerCase())
        ].slice(0, 6);

    } catch (error) {
        console.error('[Wizard] Keyword fetch error:', error);
        return getMockKeywords(query);
    }
}

// Fetch outlier/trending videos for the query
async function fetchOutlierVideos(query) {
    if (!YOUTUBE_API_KEY) {
        console.warn('[Wizard] No YouTube API key, using mock videos');
        return getMockOutliers(query);
    }

    try {
        // Search for videos
        const searchUrl = `https://www.googleapis.com/youtube/v3/search?part=snippet&q=${encodeURIComponent(query)}&type=video&maxResults=15&order=viewCount&key=${YOUTUBE_API_KEY}`;
        const searchRes = await fetch(searchUrl);
        const searchData = await searchRes.json();

        if (!searchData.items || searchData.items.length === 0) {
            return getMockOutliers(query);
        }

        // Get video IDs
        const videoIds = searchData.items.map(item => item.id.videoId).join(',');

        // Fetch detailed stats
        const statsUrl = `https://www.googleapis.com/youtube/v3/videos?part=snippet,statistics&id=${videoIds}&key=${YOUTUBE_API_KEY}`;
        const statsRes = await fetch(statsUrl);
        const statsData = await statsRes.json();

        if (!statsData.items) return getMockOutliers(query);

        // Calculate outlier scores
        const avgViews = statsData.items.reduce((sum, v) => sum + parseInt(v.statistics.viewCount || 0), 0) / statsData.items.length;

        const outliers = statsData.items
            .map(video => {
                const views = parseInt(video.statistics.viewCount || 0);
                const outlierScore = views / avgViews;

                return {
                    id: video.id,
                    title: video.snippet.title,
                    thumbnail: video.snippet.thumbnails.high?.url || video.snippet.thumbnails.default?.url,
                    channelTitle: video.snippet.channelTitle,
                    views,
                    outlierScore: outlierScore.toFixed(1),
                    isOutlier: outlierScore > 1.5
                };
            })
            .filter(v => v.isOutlier)
            .sort((a, b) => b.views - a.views)
            .slice(0, 5);

        return outliers.length > 0 ? outliers : getMockOutliers(query);

    } catch (error) {
        console.error('[Wizard] Outlier fetch error:', error);
        return getMockOutliers(query);
    }
}

// Generate AI advice using Gemini or OpenAI
async function generateAdvice(query) {
    // Extract the main topic from query
    const topic = extractTopic(query);
    console.log('[Wizard] Generating advice for topic:', topic);

    const prompt = `You are a YouTube content strategy expert specialized in helping creators make viral videos.

A creator says: "${query}"

Based on this, provide strategic advice in this exact JSON format:
{
  "tips": [
    "First specific tip for this topic (max 12 words)",
    "Second specific tip for this topic (max 12 words)",
    "Third specific tip for this topic (max 12 words)"
  ],
  "title": "A click-worthy video title using power words",
  "hook": "A compelling first sentence that grabs attention immediately"
}

IMPORTANT RULES:
- Tips MUST be specific to "${topic}" - no generic YouTube advice
- Title should include the topic and use curiosity/emotion
- Hook should directly address the viewer about ${topic}
- Return ONLY the JSON object, no other text`;

    // Try Gemini first
    if (GEMINI_API_KEY) {
        try {
            console.log('[Wizard] Calling Gemini API...');
            // Use gemini-2.0-flash-exp which is available
            const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash-exp:generateContent?key=${GEMINI_API_KEY}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    contents: [{ parts: [{ text: prompt }] }],
                    generationConfig: {
                        temperature: 0.8,
                        maxOutputTokens: 500
                    }
                })
            });

            const data = await res.json();
            console.log('[Wizard] Gemini response status:', res.status);

            if (data.error) {
                console.error('[Wizard] Gemini API error:', data.error);
            }

            const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
            console.log('[Wizard] Gemini raw response:', text?.substring(0, 200));

            if (text) {
                // Clean and parse JSON - handle various formats
                let cleaned = text
                    .replace(/```json\n?/g, '')
                    .replace(/```\n?/g, '')
                    .trim();

                // Try to find JSON object in response
                const jsonMatch = cleaned.match(/\{[\s\S]*\}/);
                if (jsonMatch) {
                    const parsed = JSON.parse(jsonMatch[0]);
                    console.log('[Wizard] Successfully parsed Gemini response');
                    return parsed;
                }
            }
        } catch (error) {
            console.error('[Wizard] Gemini error:', error.message);
        }
    }

    // Try OpenAI as fallback
    if (OPENAI_API_KEY) {
        try {
            console.log('[Wizard] Calling OpenAI API...');
            const res = await fetch('https://api.openai.com/v1/chat/completions', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${OPENAI_API_KEY}`
                },
                body: JSON.stringify({
                    model: 'gpt-3.5-turbo',
                    messages: [{ role: 'user', content: prompt }],
                    temperature: 0.8
                })
            });

            const data = await res.json();
            const text = data.choices?.[0]?.message?.content;

            if (text) {
                const jsonMatch = text.match(/\{[\s\S]*\}/);
                if (jsonMatch) {
                    console.log('[Wizard] Successfully parsed OpenAI response');
                    return JSON.parse(jsonMatch[0]);
                }
            }
        } catch (error) {
            console.error('[Wizard] OpenAI error:', error.message);
        }
    }

    // Fallback to template-based advice
    console.log('[Wizard] Using template fallback for:', topic);
    return getTemplateAdvice(query, topic);
}

// Extract main topic/subject from user query
function extractTopic(query) {
    // Remove common phrases to get the core topic
    let topic = query.toLowerCase()
        .replace(/^i want to (create|make|do|film|record|shoot)\s*(a|an)?\s*(video|content|videos)?\s*(about|on|for)?\s*/i, '')
        .replace(/^(create|make|film|record)\s*(a|an)?\s*(video|content)?\s*(about|on|for)?\s*/i, '')
        .replace(/^(how to|help me|please|can you)\s*/i, '')
        // Remove trailing video type words (review video, tutorial, etc.)
        .replace(/\s+(video|videos|content|tutorial|tutorials|guide|guides|vlog|vlogs)s?$/gi, '')
        .replace(/\s+(review|unboxing|comparison|haul)s?$/gi, '')
        .trim();

    // If topic is empty or too short, try to extract from original query
    if (topic.length < 3) {
        const words = query.toLowerCase().split(/\s+/).filter(w =>
            w.length > 3 &&
            !['want', 'create', 'make', 'video', 'about', 'help'].includes(w)
        );
        topic = words[0] || 'content';
    }

    // Capitalize first letter of each word
    return topic.split(' ').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
}

// Extract video type from query (review, tutorial, etc.)
function extractVideoType(query) {
    const lower = query.toLowerCase();
    if (lower.includes('review')) return 'review';
    if (lower.includes('tutorial')) return 'tutorial';
    if (lower.includes('unboxing')) return 'unboxing';
    if (lower.includes('comparison')) return 'comparison';
    if (lower.includes('vlog')) return 'vlog';
    if (lower.includes('guide')) return 'guide';
    return 'video';
}

// Fallback functions for when APIs are unavailable
function getMockKeywords(query) {
    const topic = extractTopic(query);
    const firstWord = topic.split(' ')[0].toLowerCase();
    return [
        { keyword: topic.toLowerCase(), volume: 'High', trend: '↑' },
        { keyword: `${firstWord} review`, volume: 'Very High', trend: '↑' },
        { keyword: `best ${firstWord} 2024`, volume: 'High', trend: '→' },
        { keyword: `${firstWord} for beginners`, volume: 'Medium', trend: '↑' },
        { keyword: `${firstWord} tips`, volume: 'Medium', trend: '→' }
    ];
}

function getMockOutliers(query) {
    const topic = extractTopic(query);
    return [
        {
            id: 'mock1',
            title: `The Ultimate ${topic} Guide You Need`,
            thumbnail: 'https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg',
            channelTitle: 'Top Creator',
            views: 2500000,
            outlierScore: '5.2',
            isOutlier: true
        },
        {
            id: 'mock2',
            title: `I Tested Every ${topic} - Here's the Best`,
            thumbnail: 'https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg',
            channelTitle: 'Trending Channel',
            views: 1800000,
            outlierScore: '3.8',
            isOutlier: true
        }
    ];
}

function getTemplateAdvice(query, topic) {
    const videoType = extractVideoType(query);
    const subject = topic.toLowerCase();

    // Build niche-specific templates based on video type
    const templates = {
        review: {
            tips: [
                `Compare at least 3 different ${subject} models side by side`,
                `Show real-world wear tests and close-up details`,
                `Include pricing and where to get best deals`
            ],
            title: `I Bought Every ${topic} So You Don't Have To - Honest Review`,
            hook: `Stop! Before you waste $200 on the wrong ${subject}, watch this first...`
        },
        tutorial: {
            tips: [
                `Start with the end result to hook viewers immediately`,
                `Break down complex ${subject} steps into bite-sized chunks`,
                `Include common mistakes and how to avoid them`
            ],
            title: `${topic} Tutorial - Complete Beginner to Pro Guide`,
            hook: `By the end of this video, you'll master ${subject} even if you've never tried it before...`
        },
        unboxing: {
            tips: [
                `Build anticipation before the actual reveal`,
                `Show every detail and accessory in the box`,
                `Give first impressions reaction authentically`
            ],
            title: `${topic} Unboxing - Was It Worth The Hype?`,
            hook: `I've been waiting 3 weeks for this ${subject} to arrive, let's see if it lives up to the hype...`
        },
        video: {
            tips: [
                `Start with a bold statement about ${subject}`,
                `Show your unique perspective or experience`,
                `End with a clear takeaway for the viewer`
            ],
            title: `The Truth About ${topic} Nobody Talks About`,
            hook: `I spent 100 hours researching ${subject} so you don't have to...`
        }
    };

    return templates[videoType] || templates.video;
}
