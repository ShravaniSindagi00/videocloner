// Event-driven content generation using AI

export async function generatePostsForEvent(event, userStyle = null) {
    const prompt = `Generate 3-5 social media post ideas for this event:

Event Name: ${event.name}
Date: ${event.date}
Description: ${event.description || 'No additional details'}
${userStyle ? `\nBrand Style: ${userStyle}` : ''}

Create posts for different platforms (YouTube, Instagram, TikTok).

For each post provide:
1. platform: "youtube" | "instagram" | "tiktok"
2. title: Catchy title/caption
3. content: Main post content (1-2 paragraphs)
4. hashtags: Array of relevant hashtags
5. cta: Call-to-action

Return as a JSON array of 3-5 posts.

Example format:
[
  {
    "platform": "youtube",
    "title": "...",
    "content": "...",
    "hashtags": ["#...", "#..."],
    "cta": "..."
  }
]

Return ONLY valid JSON, no markdown formatting.`;

    try {
        const response = await fetch('/api/gemini/generate', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ prompt })
        });

        const

            data = await response.json();

        if (data.success) {
            // Try to extract JSON from response
            const jsonMatch = data.data.match(/\[[\s\S]*\]/);
            if (jsonMatch) {
                const posts = JSON.parse(jsonMatch[0]);
                return {
                    success: true,
                    posts: posts.map(post => ({
                        ...post,
                        eventId: event.id,
                        generatedAt: new Date().toISOString()
                    }))
                };
            }
        }

        // Fallback if parsing fails
        return {
            success: false,
            error: 'Failed to parse AI response'
        };
    } catch (error) {
        console.error('Event content generation error:', error);
        return {
            success: false,
            error: error.message
        };
    }
}

export function generateFallbackPosts(event) {
    // Simple fallback if AI fails
    const platforms = ['youtube', 'instagram', 'tiktok'];

    return platforms.map(platform => ({
        platform,
        title: `${event.name} is coming soon!`,
        content: `Join us for ${event.name} on ${event.date}. ${event.description || 'Don\'t miss out!'}`,
        hashtags: ['#event', '#' + event.name.toLowerCase().replace(/\s+/g, '')],
        cta: 'Mark your calendar!',
        eventId: event.id,
        generatedAt: new Date().toISOString()
    }));
}
