// Content Idea Generator - AI-powered content suggestions

/**
 * Smart Ideas Generator - Tier-aware personalized ideas
 * Uses user's niche, interests, and available data to generate relevant ideas
 */
export async function generateSmartIdeas(context) {
    const {
        tier = 'new',           // 'established', 'watchlist', or 'new'
        niche = 'general',      // User's niche
        nicheLabel = 'General', // Human-readable niche
        interests = [],         // User's interests
        pastPerformers = [],    // Tier A: User's top videos
        competitorOutliers = [],// Tier B: Watchlist outliers
        trendingTopics = []     // Current trends
    } = context;

    let contextSection = '';
    let focusInstruction = '';

    // Build tier-specific context
    if (tier === 'established' && pastPerformers.length > 0) {
        contextSection = `
YOUR PAST TOP PERFORMERS (Analyze what worked):
${pastPerformers.map(v => `- "${v.title}" (${v.views} views)`).join('\n')}

Use these as inspiration for new content angles.`;
        focusInstruction = 'Create ideas that build on patterns from past successful videos.';

    } else if (tier === 'watchlist' && competitorOutliers.length > 0) {
        contextSection = `
COMPETITOR OUTLIERS (Videos performing above average):
${competitorOutliers.map(v => `- "${v.title}" by ${v.creator}`).join('\n')}

Remix these concepts with your unique angle.`;
        focusInstruction = 'Create "response" or "remix" ideas based on competitor hits.';

    } else {
        // Tier C: New users - use niche and interests
        contextSection = `
USER NICHE: ${nicheLabel}
INTERESTS: ${interests.length > 0 ? interests.join(', ') : 'General content'}

Create ideas that would work well for someone starting in this niche.`;
        focusInstruction = 'Focus on proven formats that work for beginners in this space.';
    }

    // Add trending if available
    const trendSection = trendingTopics.length > 0
        ? `\nCURRENT TRENDS: ${trendingTopics.join(', ')}\nTry to incorporate these when relevant.`
        : '';

    const prompt = `You are a Viral Content Strategist specializing in the ${nicheLabel} niche.

${contextSection}
${trendSection}

INSTRUCTIONS:
${focusInstruction}
Generate 5 unique video ideas that are:
- Highly engaging and click-worthy
- Relevant to the ${nicheLabel} niche
- Actionable and specific (not generic)

OUTPUT FORMAT (JSON array):
[
  {
    "title": "Attention-grabbing title",
    "description": "Brief explanation of the concept and why it works",
    "type": "remix|original|trending|evergreen",
    "source": "${tier === 'established' ? 'Based on your content' : tier === 'watchlist' ? 'Competitor Insight' : 'Niche Trend'}"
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
                    tier,
                    ideas: ideas.map((idea, idx) => ({
                        ...idea,
                        id: `smart_${Date.now()}_${idx}`,
                        generatedAt: new Date().toISOString()
                    }))
                };
            }
        }

        // Fallback
        return {
            success: true,
            tier,
            ideas: getNicheFallbackIdeas(nicheLabel, 5)
        };
    } catch (error) {
        console.error('Smart ideas generation error:', error);
        return {
            success: false,
            error: error.message,
            ideas: getNicheFallbackIdeas(nicheLabel, 5)
        };
    }
}

function getNicheFallbackIdeas(niche, count) {
    return [
        {
            title: `Top 5 Tools Every ${niche} Creator Needs`,
            description: "Tool roundups always perform well",
            type: "evergreen",
            source: "Niche Trend"
        },
        {
            title: `I Tried This for 30 Days - Here's What Happened`,
            description: "Challenge format drives engagement",
            type: "original",
            source: "Proven Format"
        },
        {
            title: `The Truth About ${niche} Nobody Talks About`,
            description: "Controversy and truth-telling hooks viewers",
            type: "original",
            source: "Niche Trend"
        },
        {
            title: `Beginner's Guide to ${niche} in 2026`,
            description: "Evergreen educational content",
            type: "evergreen",
            source: "Niche Trend"
        },
        {
            title: `Reacting to Viral ${niche} Content`,
            description: "Reaction format is highly engaging",
            type: "trending",
            source: "Proven Format"
        }
    ].slice(0, count).map((idea, i) => ({
        ...idea,
        id: `fallback_${Date.now()}_${i}`,
        generatedAt: new Date().toISOString()
    }));
}

// Original function kept for backward compatibility
export async function generateContentIdeas(options = {}) {
    const {
        niche = 'general',
        platform = 'all',
        count = 5,
        competitorVideos = [], // Array of { title, creator }
        trendingTopics = []    // Array of strings
    } = options;

    // Construct the "Remix" Context
    const competitorContext = competitorVideos.length > 0
        ? `\nHigh-Performing Competitor Concepts (Viral Structures):\n${competitorVideos.map(v => `- "${v.title}" by ${v.creator}`).join('\n')}`
        : '';

    const trendContext = trendingTopics.length > 0
        ? `\nCurrent Trending Topics/Keywords:\n${trendingTopics.join(', ')}`
        : '';

    const prompt = `Act as a Viral Content Strategist.
Your goal is to generate ${count} "Remix Concepts" for a ${niche} channel.

INPUTS:
${competitorContext}
${trendContext}

INSTRUCTIONS:
1. Analyze the *patterns* in the competitor videos (e.g., "negative framing", "listicle", "storytelling").
2. Apply those proven patterns to the provided Trending Topics (or generic Niche topics if no trends).
3. Do NOT just copy the competitor titles. Create *new* angles.

OUTPUT:
Return a JSON array of ${count} ideas.
Format:
{
  "title": "Catchy Title",
  "description": "Why this works: [Brief explanation of the pattern + trend combo]",
  "type": "remix",
  "estimatedEngagement": "high"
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
