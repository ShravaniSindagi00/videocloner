// Content Repurposing Engine - Transform videos into social posts

import { Storage } from './storage';

export async function repurposeVideoToPost(video, targetPlatform) {
    const videoData = {
        title: video.title || video.snippet?.title || '',
        description: video.description || video.snippet?.description || '',
        duration: video.duration || '',
        views: video.viewCount || video.statistics?.viewCount || '0',
        channel: video.channelTitle || video.snippet?.channelTitle || ''
    };

    const prompt = `Repurpose this YouTube video into a ${targetPlatform} post:

Title: ${videoData.title}
Description: ${videoData.description.substring(0, 500)}
Views: ${videoData.views}

Create an engaging ${targetPlatform} post that:
- Captures the key message from the video
- Is optimized for ${targetPlatform}'s format and audience
- ${targetPlatform === 'tiktok' ? 'Includes a hook to grab attention in first 3 seconds' : ''}
- ${targetPlatform === 'instagram' ? 'Works well with a visual/carousel format' : ''}
- ${targetPlatform === 'twitter' ? 'Fits character limits and uses threading if needed' : ''}
- Includes a call-to-action

Provide:
1. caption: Main post text
2. hashtags: Array of 3-5 relevant hashtags
3. hook: Opening line (for video platforms)
4. cta: Call to action

Return as JSON:
{
  "caption": "...",
  "hashtags": ["#...", "#..."],
  "hook": "...",
  "cta": "..."
}

Return ONLY valid JSON, no markdown.`;

    try {
        const response = await fetch('/api/gemini/generate', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ prompt })
        });

        const data = await response.json();

        if (data.success) {
            const jsonMatch = data.data.match(/\{[\s\S]*\}/);
            if (jsonMatch) {
                const repurposed = JSON.parse(jsonMatch[0]);
                return {
                    success: true,
                    post: {
                        ...repurposed,
                        platform: targetPlatform,
                        sourceVideo: video.id || video.videoId,
                        generatedAt: new Date().toISOString()
                    }
                };
            }
        }

        // Fallback
        return {
            success: true,
            post: createFallbackPost(videoData, targetPlatform)
        };
    } catch (error) {
        console.error('Repurposing error:', error);
        return {
            success: false,
            error: error.message,
            post: createFallbackPost(videoData, targetPlatform)
        };
    }
}

export async function repurposeToMultiplePlatforms(video) {
    const platforms = ['instagram', 'tiktok', 'twitter'];
    const results = [];

    for (const platform of platforms) {
        const result = await repurposeVideoToPost(video, platform);
        if (result.success) {
            results.push(result.post);
        }
    }

    return {
        success: true,
        posts: results
    };
}

export async function breakLongFormIntoShorts(longContent) {
    const prompt = `Break this long-form content into 3-5 bite-sized social media posts:

"${longContent}"

Each post should:
- Stand alone as valuable content
- Be concise and engaging
- Have a clear hook
- Be 1-2 paragraphs max

Return as a JSON array of post objects:
[
  {
    "title": "Title/Hook",
    "content": "Post content",
    "platform": "suggested platform (instagram/tiktok/twitter)"
  }
]

Return ONLY valid JSON, no markdown.`;

    try {
        const response = await fetch('/api/gemini/generate', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ prompt })
        });

        const data = await response.json();

        if (data.success) {
            const jsonMatch = data.data.match(/\[[\s\S]*\]/);
            if (jsonMatch) {
                const posts = JSON.parse(jsonMatch[0]);
                return {
                    success: true,
                    posts: posts.map((post, i) => ({
                        ...post,
                        id: `short_${Date.now()}_${i}`,
                        generatedAt: new Date().toISOString()
                    }))
                };
            }
        }

        return {
            success: false,
            error: 'Failed to break content into shorts'
        };
    } catch (error) {
        console.error('Content breaking error:', error);
        return {
            success: false,
            error: error.message
        };
    }
}

function createFallbackPost(videoData, targetPlatform) {
    let caption = `Check out: ${videoData.title}`;

    if (targetPlatform === 'tiktok') {
        caption = `🔥 ${videoData.title}\n\nWatch the full video to learn more!`;
    } else if (targetPlatform === 'instagram') {
        caption = `✨ ${videoData.title}\n\nDouble tap if you agree! 👇`;
    } else if (targetPlatform === 'twitter') {
        caption = `${videoData.title}\n\nThread 🧵`;
    }

    return {
        caption,
        hashtags: ['#content', '#viral', '#trending'],
        hook: videoData.title,
        cta: 'Watch the full video!',
        platform: targetPlatform,
        sourceVideo: videoData.title,
        generatedAt: new Date().toISOString()
    };
}

export function saveRepurposedPost(post) {
    const repurposed = Storage.get('sa_repurposed_posts', []);
    repurposed.unshift(post);
    Storage.set('sa_repurposed_posts', repurposed.slice(0, 50)); // Keep last 50
}

export function getRepurposedPosts() {
    return Storage.get('sa_repurposed_posts', []);
}

export async function generateMakeSeoBlog(content, source = 'url') {
    const prompt = `Write a high-quality, SEO-optimized blog post based on the following ${source}:

"${content}"

The blog post should:
1. Have a catchy, SEO-friendly H1 Title.
2. Use proper H2 and H3 subheadings for structure.
3. Have a "Key Takeaways" section at the start.
4. Be written in a professional yet engaging human tone (avoid "AI slop" or generic fluff).
5. Include a meta description (150-160 characters).
6. Be formatted in Markdown.

Return as JSON:
{
  "title": "Blog Title",
  "content": "Full markdown content...",
  "metaDescription": "...",
  "tags": ["tag1", "tag2"]
}

Return ONLY valid JSON.`;

    try {
        const response = await fetch('/api/gemini/generate', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ prompt })
        });

        const data = await response.json();

        if (data.success) {
            const jsonMatch = data.data.match(/\{[\s\S]*\}/);
            if (jsonMatch) {
                return {
                    success: true,
                    blog: JSON.parse(jsonMatch[0])
                };
            }
        }
        return { success: false, error: 'Failed to generate blog' };
    } catch (error) {
        console.error('Blog generation error:', error);
        return { success: false, error: error.message };
    }
}
