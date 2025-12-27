// Content Idea Generator - AI-powered content suggestions

export async function generateContentIdeas(options = {}) {
    const {
        niche = 'general',
        platform = 'all',
        count = 5,
        competitorInsights = null,
        trendingTopics = []
    } = options;

    const trendContext = trendingTopics.length > 0
        ? `\nCurrent trending topics to consider: ${trendingTopics.join(', ')}`
        : '';

    const competitorContext = competitorInsights
        ? `\nCompetitor insights: ${competitorInsights}`
        : '';

    const prompt = `Generate ${count} fresh and engaging content ideas for ${niche} content${platform !== 'all' ? ` on ${platform}` : ''}.${trendContext}${competitorContext}

For each idea, provide:
1. title: Catchy title/hook
2. description: Brief description (1-2 sentences)
3. type: "tutorial" | "tips" | "behind-the-scenes" | "trending" | "educational" | "entertainment"
4. estimatedEngagement: "high" | "medium" | "low"

Return as a JSON array.

Example:
[
  {
    "title": "5 Hidden Features You're Not Using",
    "description": "Reveal lesser-known features that save time and boost productivity.",
    "type": "tips",
    "estimatedEngagement": "high"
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
                const ideas = JSON.parse(jsonMatch[0]);
                return {
                    success: true,
                    ideas: ideas.map(idea => ({
                        ...idea,
                        id: `idea_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
                        generatedAt: new Date().toISOString()
                    }))
                };
            }
        }

        // Fallback ideas
        return {
            success: true,
            ideas: getFallbackIdeas(niche, count)
        };
    } catch (error) {
        console.error('Content idea generation error:', error);
        return {
            success: false,
            error: error.message,
            ideas: getFallbackIdeas(niche, count)
        };
    }
}

export async function generateQuestionPrompts(niche = 'general') {
    const prompt = `Generate 5 engaging questions to ask your audience in the ${niche} niche.

These should be questions that:
- Encourage comments and engagement
- Are relevant to your niche
- Can spark discussions
- Are open-ended

Return as a JSON array of question strings.

Example: ["What's your biggest challenge with...", "Have you tried..."]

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
                return {
                    success: true,
                    questions: JSON.parse(jsonMatch[0])
                };
            }
        }

        return {
            success: true,
            questions: [
                "What's your biggest challenge in this area?",
                "What would you like to learn more about?",
                "What's working well for you right now?"
            ]
        };
    } catch (error) {
        console.error('Question generation error:', error);
        return {
            success: false,
            error: error.message
        };
    }
}

function getFallbackIdeas(niche, count) {
    const templates = [
        {
            title: "Behind the Scenes: How We Create Content",
            description: "Show your audience the process behind your work.",
            type: "behind-the-scenes",
            estimatedEngagement: "medium"
        },
        {
            title: "5 Mistakes to Avoid",
            description: "Share common pitfalls and how to avoid them.",
            type: "educational",
            estimatedEngagement: "high"
        },
        {
            title: "Quick Tips for Beginners",
            description: "Easy-to-implement tips for those just starting out.",
            type: "tips",
            estimatedEngagement: "medium"
        },
        {
            title: "Tool Review: What We Actually Use",
            description: "Honest review of tools and resources you rely on.",
            type: "educational",
            estimatedEngagement: "high"
        },
        {
            title: "Ask Me Anything",
            description: "Open Q&A session with your audience.",
            type: "entertainment",
            estimatedEngagement: "high"
        }
    ];

    return templates.slice(0, count).map((idea, i) => ({
        ...idea,
        id: `fallback_${Date.now()}_${i}`,
        generatedAt: new Date().toISOString()
    }));
}
