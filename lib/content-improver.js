// Smart Post Composer - AI-powered content improvement

export async function improveContent(content, action, options = {}) {
    let prompt = '';

    switch (action) {
        case 'improve':
            prompt = `Improve this social media post to make it more engaging and professional:\n\n"${content}"\n\nProvide only the improved version, no explanations.`;
            break;

        case 'shorten':
            prompt = `Shorten this social media post while keeping the key message:\n\n"${content}"\n\nProvide only the shortened version, no explanations.`;
            break;

        case 'expand':
            prompt = `Expand this social media post with more detail and context:\n\n"${content}"\n\nProvide only the expanded version, no explanations.`;
            break;

        case 'tone':
            const tone = options.tone || 'professional';
            prompt = `Rewrite this social media post in a ${tone} tone:\n\n"${content}"\n\nProvide only the rewritten version, no explanations.`;
            break;

        case 'add_emojis':
            prompt = `Add relevant emojis to this social media post to make it more engaging:\n\n"${content}"\n\nProvide only the version with emojis, no explanations.`;
            break;

        case 'remove_emojis':
            prompt = `Remove all emojis from this text and make it more professional:\n\n"${content}"\n\nProvide only the text without emojis, no explanations.`;
            break;

        case 'fix_grammar':
            prompt = `Fix any grammar, spelling, or punctuation issues in this text:\n\n"${content}"\n\nProvide only the corrected version, no explanations.`;
            break;

        case 'add_hook':
            prompt = `Add a compelling hook/opening line to grab attention for this social media post:\n\n"${content}"\n\nProvide only the version with the hook, no explanations.`;
            break;

        default:
            return { success: false, error: 'Unknown action' };
    }

    try {
        const response = await fetch('/api/gemini/generate', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ prompt })
        });

        const data = await response.json();

        if (data.success) {
            // Clean up the response
            let improved = data.data.trim();

            // Remove markdown formatting if present
            improved = improved.replace(/^["']|["']$/g, '');
            improved = improved.replace(/^\*\*|\*\*$/g, '');

            return {
                success: true,
                content: improved
            };
        }

        return { success: false, error: 'AI generation failed' };
    } catch (error) {
        console.error('Content improvement error:', error);
        return { success: false, error: error.message };
    }
}

export async function generateHashtags(content, platform = 'all', count = 5) {
    const platformNote = platform !== 'all' ? ` optimized for ${platform}` : '';

    const prompt = `Generate ${count} relevant hashtags${platformNote} for this social media post:

"${content}"

Return ONLY a JSON array of hashtag strings (including the # symbol).
Example: ["#socialmedia", "#marketing", "#contentcreation"]

No explanations, just the JSON array.`;

    try {
        const response = await fetch('/api/gemini/generate', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ prompt })
        });

        const data = await response.json();

        if (data.success) {
            // Try to extract JSON array
            const jsonMatch = data.data.match(/\[[\s\S]*?\]/);
            if (jsonMatch) {
                const hashtags = JSON.parse(jsonMatch[0]);
                return {
                    success: true,
                    hashtags: hashtags.map(tag => tag.startsWith('#') ? tag : '#' + tag)
                };
            }
        }

        // Fallback
        return {
            success: true,
            hashtags: ['#content', '#socialmedia', '#marketing']
        };
    } catch (error) {
        console.error('Hashtag generation error:', error);
        return {
            success: false,
            error: error.message,
            hashtags: []
        };
    }
}

export async function generateCTA(content, platform = 'all') {
    const prompt = `Create a compelling call-to-action (CTA) for this social media post${platform !== 'all' ? ` on ${platform}` : ''}:

"${content}"

Provide ONLY the CTA text (1-2 sentences), no explanations.`;

    try {
        const response = await fetch('/api/gemini/generate', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ prompt })
        });

        const data = await response.json();

        if (data.success) {
            return {
                success: true,
                cta: data.data.trim().replace(/^["']|["']$/g, '')
            };
        }

        return { success: false, error: 'CTA generation failed' };
    } catch (error) {
        console.error('CTA generation error:', error);
        return { success: false, error: error.message };
    }
}
