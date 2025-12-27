// AI Content Studio - Multi-variation content generator

export async function generateContentVariations(input, options = {}) {
    const {
        platforms = ['youtube', 'instagram', 'tiktok'],
        tones = ['professional', 'casual', 'energetic'],
        count = 5,
        userStyle = null,
        includeHashtags = true,
        includeCTA = true
    } = options;

    const styleContext = userStyle
        ? `\n\nUser's brand style: ${userStyle}`
        : '';

    const prompt = `Generate ${count} unique variations of this content idea across different platforms and tones:

"${input}"
${styleContext}

Create variations for these platforms: ${platforms.join(', ')}
Use these tones: ${tones.join(', ')}

For each variation provide:
1. platform: "${platforms.join('" | "')}"
2. tone: "${tones.join('" | "')}"
3. title: Catchy title/hook optimized for that platform
4. content: Main post content (optimized length for platform)
5. hashtags: Array of 3-5 relevant hashtags (if ${includeHashtags})
6. cta: Call-to-action (if ${includeCTA})
7. format: "short-form" | "long-form" | "thread"

Platform-specific requirements:
- YouTube: Longer, detailed, can use timestamps
- Instagram: Visual-first, emoji-friendly, 2-3 paragraphs max
- TikTok: Hook in first 3 seconds, casual tone, trending sounds context

Return as JSON array:
[
  {
    "platform": "youtube",
    "tone": "professional",
    "title": "...",
    "content": "...",
    "hashtags": ["#...", "#..."],
    "cta": "...",
    "format": "long-form"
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
                const variations = JSON.parse(jsonMatch[0]);
                return {
                    success: true,
                    variations: variations.map((v, i) => ({
                        ...v,
                        id: `variation_${Date.now()}_${i}`,
                        sourceIdea: input,
                        generatedAt: new Date().toISOString()
                    }))
                };
            }
        }

        // Fallback
        return {
            success: true,
            variations: createFallbackVariations(input, platforms, tones, count)
        };
    } catch (error) {
        console.error('Content variation error:', error);
        return {
            success: false,
            error: error.message,
            variations: createFallbackVariations(input, platforms, tones, count)
        };
    }
}

export async function generatePlatformAdaptation(content, fromPlatform, toPlatform) {
    const prompt = `Adapt this ${fromPlatform} content for ${toPlatform}:

"${content}"

Requirements for ${toPlatform}:
${getPlatformRequirements(toPlatform)}

Provide:
- Adapted content optimized for ${toPlatform}
- Suggested format/structure
- Platform-specific best practices applied

Return as JSON:
{
  "content": "...",
  "title": "...",
  "format": "...",
  "tips": ["tip 1", "tip 2"]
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
                return {
                    success: true,
                    adaptation: JSON.parse(jsonMatch[0])
                };
            }
        }

        return { success: false, error: 'Adaptation failed' };
    } catch (error) {
        console.error('Platform adaptation error:', error);
        return { success: false, error: error.message };
    }
}

export async function generateToneVariations(content, tones = ['professional', 'casual', 'energetic']) {
    const prompt = `Rewrite this content in ${tones.length} different tones:

"${content}"

Tones to create: ${tones.join(', ')}

For each tone:
- Maintain the core message
- Adjust vocabulary, style, and energy level
- Keep it authentic to that tone

Return as JSON array:
[
  {
    "tone": "professional",
    "content": "..."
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
                return {
                    success: true,
                    variations: JSON.parse(jsonMatch[0])
                };
            }
        }

        return { success: false, error: 'Tone variation failed' };
    } catch (error) {
        console.error('Tone variation error:', error);
        return { success: false, error: error.message };
    }
}

function getPlatformRequirements(platform) {
    const requirements = {
        youtube: '- Longer format (can be 3-5 minutes of content)\n- Educational or entertaining\n- Use timestamps/chapters\n- Strong hook in first 10 seconds',
        instagram: '- Visual-first approach\n- 2-3 paragraphs max\n- Emoji-friendly\n- Carousel or Reel format consideration',
        tiktok: '- Hook in first 3 seconds\n- Casual, authentic tone\n- Trending audio/format awareness\n- 15-60 seconds of content',
        twitter: '- Concise (280 characters or thread)\n- Quotable snippets\n- Thread structure if needed\n- Engaging first tweet'
    };

    return requirements[platform] || 'Optimize for engagement and clarity';
}

function createFallbackVariations(input, platforms, tones, count) {
    const variations = [];
    let index = 0;

    for (const platform of platforms) {
        for (const tone of tones) {
            if (index >= count) break;

            variations.push({
                id: `fallback_${Date.now()}_${index}`,
                platform,
                tone,
                title: `${input} (${platform} - ${tone})`,
                content: `${input}\n\nOptimized for ${platform} with a ${tone} tone.`,
                hashtags: ['#content', '#' + platform, '#' + tone],
                cta: `Check out more ${platform} content!`,
                format: platform === 'youtube' ? 'long-form' : 'short-form',
                sourceIdea: input,
                generatedAt: new Date().toISOString()
            });

            index++;
        }
        if (index >= count) break;
    }

    return variations.slice(0, count);
}

export function saveVariation(variation) {
    const variations = getStoredVariations();
    variations.unshift(variation);

    if (typeof window !== 'undefined') {
        localStorage.setItem('sa_content_variations', JSON.stringify(variations.slice(0, 100)));
    }
}

export function getStoredVariations() {
    if (typeof window !== 'undefined') {
        const stored = localStorage.getItem('sa_content_variations');
        return stored ? JSON.parse(stored) : [];
    }
    return [];
}
